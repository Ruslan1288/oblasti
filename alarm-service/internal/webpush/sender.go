package webpush

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"

	webpushlib "github.com/SherClockHolmes/webpush-go"
	"go.uber.org/zap"
)

type Payload struct {
	Title string `json:"title"`
	Body  string `json:"body"`
	Tag   string `json:"tag,omitempty"`
	URL   string `json:"url,omitempty"`
}

type Sender struct {
	vapidPublic  string
	vapidPrivate string
	subject      string
	store        *Store
	log          *zap.Logger
}

func NewSender(store *Store, vapidPublic, vapidPrivate, subject string, log *zap.Logger) *Sender {
	return &Sender{
		vapidPublic:  vapidPublic,
		vapidPrivate: vapidPrivate,
		subject:      subject,
		store:        store,
		log:          log,
	}
}

func (s *Sender) SendToOblast(ctx context.Context, oblastTitle string, payload Payload) {
	if s.vapidPublic == "" || s.vapidPrivate == "" {
		return
	}

	subs, err := s.store.GetSubscriptionsForOblast(ctx, oblastTitle)
	if err != nil {
		s.log.Error("get webpush subscriptions failed", zap.Error(err))
		return
	}
	if len(subs) == 0 {
		return
	}

	data, err := json.Marshal(payload)
	if err != nil {
		s.log.Error("marshal webpush payload failed", zap.Error(err))
		return
	}

	sent, failed := 0, 0
	for _, sub := range subs {
		if err := s.send(sub, data); err != nil {
			s.log.Warn("webpush send failed",
				zap.String("endpoint", sub.Endpoint),
				zap.Error(err),
			)
			failed++
		} else {
			sent++
		}
	}
	s.log.Info("webpush sent",
		zap.String("oblast", oblastTitle),
		zap.Int("sent", sent),
		zap.Int("failed", failed),
	)
}

func (s *Sender) send(sub Subscription, data []byte) error {
	resp, err := webpushlib.SendNotification(data, &webpushlib.Subscription{
		Endpoint: sub.Endpoint,
		Keys: webpushlib.Keys{
			P256dh: sub.Keys.P256dh,
			Auth:   sub.Keys.Auth,
		},
	}, &webpushlib.Options{
		HTTPClient:      &http.Client{},
		VAPIDPublicKey:  s.vapidPublic,
		VAPIDPrivateKey: s.vapidPrivate,
		Subscriber:      s.subject,
		TTL:             60,
	})
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 400 {
		return fmt.Errorf("HTTP %d", resp.StatusCode)
	}
	return nil
}
