package alerts

import (
	"context"
	"fmt"
	"time"

	"github.com/oblasti/alarm-service/internal/cache"
	"github.com/oblasti/alarm-service/internal/events"
	"github.com/oblasti/alarm-service/internal/history"
	"github.com/oblasti/alarm-service/internal/model"
	"github.com/oblasti/alarm-service/internal/notify"
	"github.com/oblasti/alarm-service/internal/tokens"
	"github.com/oblasti/alarm-service/internal/webpush"
	"go.uber.org/zap"
)

type Poller struct {
	client     *APIClient
	cache      cache.AlarmCache
	history    *history.Store
	events     *events.Store
	pusher     notify.Pusher
	tokenStore *tokens.Store
	wpSender   *webpush.Sender
	interval   time.Duration
	log        *zap.Logger

	prev map[string]model.RegionStatus
	etag string
}

func NewPoller(client *APIClient, c cache.AlarmCache, h *history.Store, ev *events.Store, pusher notify.Pusher,
	tokenStore *tokens.Store, wpSender *webpush.Sender, interval time.Duration, log *zap.Logger) *Poller {
	return &Poller{
		client:     client,
		cache:      c,
		history:    h,
		events:     ev,
		pusher:     pusher,
		tokenStore: tokenStore,
		wpSender:   wpSender,
		interval:   interval,
		log:        log,
		prev:       make(map[string]model.RegionStatus),
	}
}

func (p *Poller) Run(ctx context.Context) {
	p.log.Info("alarm poller started", zap.Duration("interval", p.interval))
	ticker := time.NewTicker(p.interval)
	defer ticker.Stop()

	p.poll(ctx)

	for {
		select {
		case <-ctx.Done():
			p.log.Info("alarm poller stopped")
			return
		case <-ticker.C:
			p.poll(ctx)
		}
	}
}

func (p *Poller) poll(ctx context.Context) {
	alerts, newETag, err := p.client.FetchActiveWithETag(ctx, p.etag)
	if err != nil {
		p.log.Error("fetch alerts failed", zap.Error(err))
		return
	}
	if alerts == nil {
		return // 304 Not Modified
	}
	p.etag = newETag

	curr := p.buildCurrentState(alerts)
	transitions := p.diffStates(p.prev, curr)
	p.prev = curr

	if err := p.cache.SetAllStatuses(ctx, curr); err != nil {
		p.log.Error("cache set all statuses failed", zap.Error(err))
	}

	districts := p.buildDistricts(alerts)
	if err := p.cache.SetAllDistricts(ctx, districts); err != nil {
		p.log.Error("cache set districts failed", zap.Error(err))
	}

	if len(transitions) > 0 {
		now := time.Now().UTC()

		active := make([]string, 0, len(curr))
		for _, s := range curr {
			active = append(active, s.OblastTitle)
		}
		entry := model.HistoryEntry{Timestamp: now, ActiveOblasts: active}
		if err := p.history.Push(ctx, entry); err != nil {
			p.log.Error("push history to postgres failed", zap.Error(err))
		}

		for _, t := range transitions {
			eventType := "allclear"
			if t.activated {
				eventType = "alarm"
			}
			ev := model.AlarmEvent{
				OblastUID:  t.status.OblastUID,
				OblastName: t.status.OblastTitle,
				EventType:  eventType,
				OccurredAt: now,
			}
			if err := p.events.Push(ctx, ev); err != nil {
				p.log.Error("push alarm event failed", zap.Error(err))
			}
		}
	}

	for _, t := range transitions {
		p.sendPush(ctx, t)
	}
}

type transition struct {
	status    model.RegionStatus
	activated bool
}

func (p *Poller) buildDistricts(alerts []model.Alert) []model.DistrictStatus {
	seen := make(map[string]bool)
	var districts []model.DistrictStatus
	for _, a := range alerts {
		// Включаємо h=громада, r=район, c=місто — все крім o=область
		if a.LocationType == "o" || a.LocationUID == 0 || a.OblastName == "" {
			continue
		}
		uid := fmt.Sprintf("%d", a.LocationUID)
		if seen[uid] {
			continue
		}
		seen[uid] = true
		districts = append(districts, model.DistrictStatus{
			DistrictUID:  uid,
			DistrictName: a.LocationName,
			OblastName:   a.OblastName,
			RaionName:    a.RaionName,
			AlertType:    model.AlertTypeFromInt(a.AlertTypeInt),
			Since:        time.Unix(a.StartedAt, 0).UTC(),
		})
	}
	return districts
}

func (p *Poller) buildCurrentState(alerts []model.Alert) map[string]model.RegionStatus {
	now := time.Now().UTC()
	curr := make(map[string]model.RegionStatus)
	for _, a := range alerts {
		// Беремо тільки oblast-рівень (t="o") — це тривога на весь регіон
		if a.LocationType != "o" || a.LocationUID == 0 {
			continue
		}
		uid := fmt.Sprintf("%d", a.LocationUID)
		if _, exists := curr[uid]; !exists {
			since := time.Unix(a.StartedAt, 0).UTC()
			curr[uid] = model.RegionStatus{
				OblastUID:   uid,
				OblastTitle: a.LocationName,
				Active:      true,
				AlertType:   model.AlertTypeFromInt(a.AlertTypeInt),
				Since:       &since,
				UpdatedAt:   now,
			}
		}
	}
	return curr
}

func (p *Poller) diffStates(prev, curr map[string]model.RegionStatus) []transition {
	var transitions []transition
	now := time.Now().UTC()

	for uid, cs := range curr {
		ps, wasActive := prev[uid]
		if !wasActive || (!ps.Active && cs.Active) {
			transitions = append(transitions, transition{status: cs, activated: true})
		}
	}

	for uid, ps := range prev {
		if _, stillActive := curr[uid]; !stillActive && ps.Active {
			transitions = append(transitions, transition{
				status: model.RegionStatus{
					OblastUID:   ps.OblastUID,
					OblastTitle: ps.OblastTitle,
					Active:      false,
					UpdatedAt:   now,
				},
				activated: false,
			})
		}
	}
	return transitions
}

func (p *Poller) sendPush(ctx context.Context, t transition) {
	var title, body string

	if t.activated {
		title = "🚨 Повітряна тривога"
		body = "Оголошено тривогу в " + t.status.OblastTitle + ". Негайно перейдіть у безпечне місце!"
	} else {
		title = "✅ Відбій тривоги"
		body = "Тривогу в " + t.status.OblastTitle + " скасовано. Залишайтеся обережними."
	}

	data := map[string]string{
		"oblast_uid": t.status.OblastUID,
		"alert_type": string(t.status.AlertType),
		"activated":  fmt.Sprintf("%t", t.activated),
		"screen":     "alarm",
	}

	deviceTokens, err := p.tokenStore.GetTokensForOblast(ctx, t.status.OblastUID, t.status.OblastTitle)
	if err != nil {
		p.log.Error("get tokens for oblast failed",
			zap.String("oblast_uid", t.status.OblastUID),
			zap.Error(err),
		)
		return
	}

	// Web Push (PWA)
	go p.wpSender.SendToOblast(ctx, t.status.OblastTitle, webpush.Payload{
		Title: title,
		Body:  body,
		Tag:   "alarm-" + t.status.OblastUID,
		URL:   "/alarms",
	})

	if len(deviceTokens) == 0 {
		p.log.Info("no expo tokens for oblast, skipping mobile push",
			zap.String("oblast", t.status.OblastTitle),
		)
		return
	}

	if err := p.pusher.SendToTokens(ctx, deviceTokens, title, body, data); err != nil {
		p.log.Error("send push failed",
			zap.String("oblast", t.status.OblastTitle),
			zap.Bool("activated", t.activated),
			zap.Error(err),
		)
	} else {
		p.log.Info("push sent",
			zap.String("oblast", t.status.OblastTitle),
			zap.Bool("activated", t.activated),
			zap.Int("tokens", len(deviceTokens)),
		)
	}
}
