package scheduler

import (
	"context"
	"fmt"
	"time"

	"github.com/oblasti/curfew-service/internal/curfew"
	"github.com/oblasti/curfew-service/internal/notify"
	"go.uber.org/zap"
)

type ReminderScheduler struct {
	repo            *curfew.Repository
	fcm             notify.FCMClient
	reminderMinutes int
	log             *zap.Logger
}

func NewReminderScheduler(repo *curfew.Repository, fcm notify.FCMClient, reminderMinutes int, log *zap.Logger) *ReminderScheduler {
	return &ReminderScheduler{
		repo:            repo,
		fcm:             fcm,
		reminderMinutes: reminderMinutes,
		log:             log,
	}
}

func (s *ReminderScheduler) Run(ctx context.Context) {
	s.log.Info("curfew reminder scheduler started", zap.Int("reminder_minutes", s.reminderMinutes))
	ticker := time.NewTicker(time.Minute)
	defer ticker.Stop()

	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			s.check(ctx)
		}
	}
}

func (s *ReminderScheduler) check(ctx context.Context) {
	upcoming, err := s.repo.FindUpcoming(ctx, s.reminderMinutes+1)
	if err != nil {
		s.log.Error("find upcoming curfews", zap.Error(err))
		return
	}

	for _, c := range upcoming {
		minutesLeft := int(time.Until(c.StartsAt).Minutes())

		// Відправляємо лише якщо залишилось <= reminderMinutes хвилин
		if minutesLeft > s.reminderMinutes {
			continue
		}

		topic := topicForScope(c.Scope, c.DistrictName)
		title := "⚠️ Комендантська година"
		body := fmt.Sprintf("Через %d хв починається комендантська година. %s", minutesLeft, c.Title)

		if err := s.fcm.SendToTopic(ctx, topic, title, body, map[string]string{
			"screen":    "curfew",
			"curfew_id": fmt.Sprint(c.ID),
		}); err != nil {
			s.log.Error("send curfew reminder", zap.Int64("id", c.ID), zap.Error(err))
			continue
		}

		if err := s.repo.MarkNotified(ctx, c.ID); err != nil {
			s.log.Error("mark notified", zap.Int64("id", c.ID), zap.Error(err))
		} else {
			s.log.Info("curfew reminder sent", zap.Int64("id", c.ID), zap.String("topic", topic))
		}
	}
}

func topicForScope(scope curfew.Scope, district string) string {
	switch scope {
	case curfew.ScopeKyivCity:
		return "curfew.kyiv_city"
	case curfew.ScopeDistrict:
		return "curfew.district." + district
	default:
		return "curfew.kyiv_oblast"
	}
}
