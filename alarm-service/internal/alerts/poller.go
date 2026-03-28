package alerts

import (
	"context"
	"fmt"
	"time"

	"github.com/oblasti/alarm-service/internal/cache"
	"github.com/oblasti/alarm-service/internal/model"
	"github.com/oblasti/alarm-service/internal/notify"
	"go.uber.org/zap"
)

type Poller struct {
	client   *APIClient
	cache    cache.AlarmCache
	pusher   notify.Pusher
	interval time.Duration
	log      *zap.Logger

	prev map[string]model.RegionStatus
	etag string
}

func NewPoller(client *APIClient, c cache.AlarmCache, pusher notify.Pusher,
	interval time.Duration, log *zap.Logger) *Poller {
	return &Poller{
		client:   client,
		cache:    c,
		pusher:   pusher,
		interval: interval,
		log:      log,
		prev:     make(map[string]model.RegionStatus),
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

	for _, t := range transitions {
		p.sendPush(ctx, t)
	}
}

type transition struct {
	status    model.RegionStatus
	activated bool
}

func (p *Poller) buildCurrentState(alerts []model.Alert) map[string]model.RegionStatus {
	now := time.Now().UTC()
	curr := make(map[string]model.RegionStatus)
	for _, a := range alerts {
		if a.LocationOblastUID == "" || a.FinishedAt != nil {
			continue
		}
		uid := a.LocationOblastUID
		if _, exists := curr[uid]; !exists {
			since := a.StartedAt
			curr[uid] = model.RegionStatus{
				OblastUID:   uid,
				OblastTitle: a.LocationOblast,
				Active:      true,
				AlertType:   a.AlertType,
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
	topic := "alarm." + t.status.OblastUID
	var title, body string

	if t.activated {
		title = "🚨 Повітряна тривога"
		body = "Оголошено тривогу в " + t.status.OblastTitle + ". Негайно прямуйте до укриття!"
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

	if err := p.pusher.SendToTopic(ctx, topic, title, body, data); err != nil {
		p.log.Error("send push failed",
			zap.String("topic", topic),
			zap.Bool("activated", t.activated),
			zap.Error(err),
		)
	} else {
		p.log.Info("push sent",
			zap.String("oblast", t.status.OblastTitle),
			zap.Bool("activated", t.activated),
		)
	}
}
