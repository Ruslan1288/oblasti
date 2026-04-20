package main

import (
	"context"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/oblasti/alarm-service/internal/alerts"
	"github.com/oblasti/alarm-service/internal/cache"
	"github.com/oblasti/alarm-service/internal/config"
	"github.com/oblasti/alarm-service/internal/events"
	"github.com/oblasti/alarm-service/internal/handler"
	"github.com/oblasti/alarm-service/internal/history"
	"github.com/oblasti/alarm-service/internal/notify"
	"github.com/oblasti/alarm-service/internal/tokens"
	"github.com/oblasti/alarm-service/internal/webpush"
	"go.uber.org/zap"
)

func main() {
	cfg, err := config.Load()
	if err != nil {
		panic("config load: " + err.Error())
	}

	log, _ := zap.NewProduction()
	defer log.Sync()

	ctx := context.Background()

	// PostgreSQL
	dbPool, err := pgxpool.New(ctx, cfg.PostgresDSN)
	if err != nil {
		log.Fatal("postgres connect", zap.Error(err))
	}
	defer dbPool.Close()
	if err := dbPool.Ping(ctx); err != nil {
		log.Fatal("postgres ping", zap.Error(err))
	}
	log.Info("postgres connected")
	historyStore := history.NewStore(dbPool)
	eventsStore := events.NewStore(dbPool)

	// Redis cache
	alarmCache, err := cache.NewRedisCache(cfg.RedisAddr, cfg.RedisPassword)
	if err != nil {
		log.Fatal("redis connect", zap.Error(err))
	}
	tokenStore := tokens.NewStore(alarmCache.Client())
	wpStore := webpush.NewStore(alarmCache.Client())
	wpSender := webpush.NewSender(wpStore, cfg.VAPIDPublicKey, cfg.VAPIDPrivateKey, cfg.VAPIDSubject, log)

	// Firebase FCM + Expo routing
	fcmPusher, err := notify.NewFCMPusher(ctx, cfg.FirebaseCredentialsJSON, log)
	if err != nil {
		log.Fatal("fcm init", zap.Error(err))
	}
	pusher := notify.NewRoutingPusher(fcmPusher, log)

	// Alerts poller
	apiClient := alerts.NewAPIClient(cfg.AlertsAPIBaseURL, cfg.AlertsAPIToken)
	poller := alerts.NewPoller(apiClient, alarmCache, historyStore, eventsStore, pusher, tokenStore, wpSender, cfg.AlertsPollInterval, log)

	pollCtx, cancelPoll := context.WithCancel(ctx)
	defer cancelPoll()
	go poller.Run(pollCtx)

	// HTTP server
	router := handler.NewRouter(alarmCache, historyStore, eventsStore, tokenStore, wpStore, cfg.VAPIDPublicKey, log)
	srv := &http.Server{
		Addr:         ":" + cfg.HTTPPort,
		Handler:      router,
		ReadTimeout:  10 * time.Second,
		WriteTimeout: 10 * time.Second,
		IdleTimeout:  60 * time.Second,
	}

	go func() {
		log.Info("alarm-service started", zap.String("port", cfg.HTTPPort))
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatal("http server", zap.Error(err))
		}
	}()

	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	log.Info("shutting down...")
	cancelPoll()
	shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	srv.Shutdown(shutdownCtx)
}
