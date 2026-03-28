package notify

import (
	"context"
	"fmt"
	"os"
	"strings"

	firebase "firebase.google.com/go/v4"
	"firebase.google.com/go/v4/messaging"
	"go.uber.org/zap"
	"google.golang.org/api/option"
)

// Pusher — інтерфейс надсилання push-сповіщень
type Pusher interface {
	SendToTopic(ctx context.Context, topic, title, body string, data map[string]string) error
	SendToTokens(ctx context.Context, tokens []string, title, body string, data map[string]string) error
}

type fcmPusher struct{ client *messaging.Client }

type mockPusher struct{ log *zap.Logger }

func (m *mockPusher) SendToTopic(_ context.Context, topic, title, _ string, _ map[string]string) error {
	m.log.Info("[fcm:mock] SendToTopic", zap.String("topic", topic), zap.String("title", title))
	return nil
}
func (m *mockPusher) SendToTokens(_ context.Context, tokens []string, title, _ string, _ map[string]string) error {
	m.log.Info("[fcm:mock] SendToTokens", zap.Int("count", len(tokens)), zap.String("title", title))
	return nil
}

// NewFCMPusher ініціалізує FCM.
// Пріоритет: GOOGLE_APPLICATION_CREDENTIALS (файл) > FIREBASE_CREDENTIALS_JSON (inline).
// Якщо credentials placeholder — mock режим.
func NewFCMPusher(ctx context.Context, credentialsJSON string, log *zap.Logger) (Pusher, error) {
	var opt option.ClientOption

	if filePath := os.Getenv("GOOGLE_APPLICATION_CREDENTIALS"); filePath != "" {
		log.Info("FCM using credentials file", zap.String("path", filePath))
		opt = option.WithCredentialsFile(filePath)
	} else if isPlaceholder(credentialsJSON) {
		log.Warn("FCM mock mode — push notifications disabled (no real credentials)")
		return &mockPusher{log: log}, nil
	} else {
		opt = option.WithCredentialsJSON([]byte(credentialsJSON))
	}

	app, err := firebase.NewApp(ctx, nil, opt)
	if err != nil {
		return nil, fmt.Errorf("firebase init: %w", err)
	}
	client, err := app.Messaging(ctx)
	if err != nil {
		return nil, fmt.Errorf("firebase messaging client: %w", err)
	}
	log.Info("FCM initialized")
	return &fcmPusher{client: client}, nil
}

func isPlaceholder(json string) bool {
	return !strings.Contains(json, `"private_key"`) ||
		strings.Contains(json, `"project_id":"placeholder"`)
}

func (f *fcmPusher) SendToTopic(ctx context.Context, topic, title, body string, data map[string]string) error {
	_, err := f.client.Send(ctx, &messaging.Message{
		Topic:        topic,
		Notification: &messaging.Notification{Title: title, Body: body},
		Data:         data,
		Android: &messaging.AndroidConfig{
			Priority: "high",
			Notification: &messaging.AndroidNotification{
				ChannelID: "air_raid_alerts",
				Priority:  messaging.PriorityHigh,
			},
		},
		APNS: &messaging.APNSConfig{
			Headers: map[string]string{"apns-priority": "10", "apns-push-type": "alert"},
			Payload: &messaging.APNSPayload{
				Aps: &messaging.Aps{
					CriticalSound: &messaging.CriticalSound{
						Name:     "air_raid.aiff",
						Critical: true,
						Volume:   1.0,
					},
				},
			},
		},
	})
	return err
}

func (f *fcmPusher) SendToTokens(ctx context.Context, tokens []string, title, body string, data map[string]string) error {
	const batchSize = 500
	for i := 0; i < len(tokens); i += batchSize {
		end := i + batchSize
		if end > len(tokens) {
			end = len(tokens)
		}
		if _, err := f.client.SendEachForMulticast(ctx, &messaging.MulticastMessage{
			Tokens:       tokens[i:end],
			Notification: &messaging.Notification{Title: title, Body: body},
			Data:         data,
			Android:      &messaging.AndroidConfig{Priority: "high"},
		}); err != nil {
			return fmt.Errorf("send batch %d: %w", i/batchSize, err)
		}
	}
	return nil
}
