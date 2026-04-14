package notify

import (
	"context"
	"strings"

	"go.uber.org/zap"
)

// routingPusher автоматично визначає тип токена і надсилає через відповідний сервіс:
// - ExponentPushToken[...] → Expo Push API
// - все інше → FCM
type routingPusher struct {
	fcm  Pusher
	expo *expoPusher
	log  *zap.Logger
}

func NewRoutingPusher(fcm Pusher, log *zap.Logger) Pusher {
	return &routingPusher{fcm: fcm, expo: newExpoPusher(), log: log}
}

func (r *routingPusher) SendToTopic(ctx context.Context, topic, title, body string, data map[string]string) error {
	return r.fcm.SendToTopic(ctx, topic, title, body, data)
}

func (r *routingPusher) SendToTokens(ctx context.Context, tokenList []string, title, body string, data map[string]string) error {
	var expoTokens, fcmTokens []string
	for _, t := range tokenList {
		if strings.HasPrefix(t, "ExponentPushToken[") {
			expoTokens = append(expoTokens, t)
		} else {
			fcmTokens = append(fcmTokens, t)
		}
	}

	if len(expoTokens) > 0 {
		r.log.Info("sending via Expo Push", zap.Int("tokens", len(expoTokens)))
		if err := r.expo.send(ctx, expoTokens, title, body, data); err != nil {
			r.log.Error("expo push failed", zap.Error(err))
		}
	}

	if len(fcmTokens) > 0 {
		r.log.Info("sending via FCM", zap.Int("tokens", len(fcmTokens)))
		return r.fcm.SendToTokens(ctx, fcmTokens, title, body, data)
	}

	return nil
}
