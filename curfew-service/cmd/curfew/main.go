package main

import (
	"context"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/oblasti/curfew-service/internal/config"
	"github.com/oblasti/curfew-service/internal/curfew"
	"github.com/oblasti/curfew-service/internal/db"
	"github.com/oblasti/curfew-service/internal/handler"
	"github.com/oblasti/curfew-service/internal/notify"
	"github.com/oblasti/curfew-service/internal/scheduler"
	"go.uber.org/zap"
)

func main() {
	cfg, err := config.Load()
	if err != nil {
		panic("config: " + err.Error())
	}

	log, _ := zap.NewProduction()
	defer log.Sync()

	ctx := context.Background()

	pool, err := db.NewPool(ctx, cfg.DatabaseURL)
	if err != nil {
		log.Fatal("postgres connect", zap.Error(err))
	}
	defer pool.Close()

	fcm, err := notify.NewFCMClient(ctx, cfg.FirebaseCredentialsJSON, log)
	if err != nil {
		log.Fatal("fcm init", zap.Error(err))
	}

	repo := curfew.NewRepository(pool)

	// Планувальник нагадувань
	reminderSched := scheduler.NewReminderScheduler(repo, fcm, cfg.ReminderMinutesBefore, log)
	schedCtx, cancelSched := context.WithCancel(ctx)
	defer cancelSched()
	go reminderSched.Run(schedCtx)

	router := handler.NewRouter(repo, fcm, cfg.AdminAPIKey, log)
	srv := &http.Server{
		Addr:         ":" + cfg.HTTPPort,
		Handler:      router,
		ReadTimeout:  10 * time.Second,
		WriteTimeout: 10 * time.Second,
		IdleTimeout:  60 * time.Second,
	}

	go func() {
		log.Info("curfew-service started", zap.String("port", cfg.HTTPPort))
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatal("http server", zap.Error(err))
		}
	}()

	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	log.Info("shutting down...")
	cancelSched()
	shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	srv.Shutdown(shutdownCtx)
}
