package main

import (
	"context"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/oblasti/shelters-service/internal/complaint"
	"github.com/oblasti/shelters-service/internal/config"
	"github.com/oblasti/shelters-service/internal/db"
	"github.com/oblasti/shelters-service/internal/geojson"
	"github.com/oblasti/shelters-service/internal/handler"
	"github.com/oblasti/shelters-service/internal/shelter"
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

	shelterRepo := shelter.NewRepository(pool)
	complaintRepo := complaint.NewRepository(pool)

	ttl := time.Duration(cfg.GeoJSONCacheTTLSecs) * time.Second
	geoCache := geojson.NewCache(ttl, shelterRepo.GetAllAsGeoJSON)

	// Прогріваємо кеш при старті
	if _, err := geoCache.Get(ctx); err != nil {
		log.Warn("geojson cache warm-up failed", zap.Error(err))
	}

	router := handler.NewRouter(shelterRepo, complaintRepo, geoCache, log)
	srv := &http.Server{
		Addr:         ":" + cfg.HTTPPort,
		Handler:      router,
		ReadTimeout:  15 * time.Second,
		WriteTimeout: 30 * time.Second,
		IdleTimeout:  60 * time.Second,
	}

	go func() {
		log.Info("shelters-service started", zap.String("port", cfg.HTTPPort))
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatal("http server", zap.Error(err))
		}
	}()

	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	log.Info("shutting down...")
	shutdownCtx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()
	srv.Shutdown(shutdownCtx)
}
