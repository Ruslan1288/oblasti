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

type FCMClient interface {
	SendToTopic(ctx context.Context, topic, title, body string, data map[string]string) error
}

type fcmClient struct{ client *messaging.Client }
type mockClient struct{ log *zap.Logger }

func (m *mockClient) SendToTopic(_ context.Context, topic, title, _ string, _ map[string]string) error {
	m.log.Info("[fcm:mock] SendToTopic", zap.String("topic", topic), zap.String("title", title))
	return nil
}

func NewFCMClient(ctx context.Context, credentialsJSON string, log *zap.Logger) (FCMClient, error) {
	var opt option.ClientOption

	if filePath := os.Getenv("GOOGLE_APPLICATION_CREDENTIALS"); filePath != "" {
		log.Info("FCM using credentials file", zap.String("path", filePath))
		opt = option.WithCredentialsFile(filePath)
	} else if !strings.Contains(credentialsJSON, `"private_key"`) ||
		strings.Contains(credentialsJSON, `"project_id":"placeholder"`) {
		log.Warn("FCM mock mode — push notifications disabled")
		return &mockClient{log: log}, nil
	} else {
		opt = option.WithCredentialsJSON([]byte(credentialsJSON))
	}

	app, err := firebase.NewApp(ctx, nil, opt)
	if err != nil {
		return nil, fmt.Errorf("firebase init: %w", err)
	}
	client, err := app.Messaging(ctx)
	if err != nil {
		return nil, fmt.Errorf("messaging client: %w", err)
	}
	log.Info("FCM initialized")
	return &fcmClient{client: client}, nil
}

func (f *fcmClient) SendToTopic(ctx context.Context, topic, title, body string, data map[string]string) error {
	_, err := f.client.Send(ctx, &messaging.Message{
		Topic:        topic,
		Notification: &messaging.Notification{Title: title, Body: body},
		Data:         data,
		Android:      &messaging.AndroidConfig{Priority: "high"},
		APNS: &messaging.APNSConfig{
			Headers: map[string]string{"apns-priority": "10"},
			Payload: &messaging.APNSPayload{
				Aps: &messaging.Aps{Sound: "default"},
			},
		},
	})
	return err
}
