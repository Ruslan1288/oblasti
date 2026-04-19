package config

import (
	"os"

	"github.com/kelseyhightower/envconfig"
)

type Config struct {
	DatabaseURL             string `envconfig:"DATABASE_URL" required:"true"`
	FirebaseCredentialsJSON string `envconfig:"FIREBASE_CREDENTIALS_JSON" required:"true"`
	AdminAPIKey             string `envconfig:"ADMIN_API_KEY" required:"true"`
	ReminderMinutesBefore   int    `envconfig:"CURFEW_REMINDER_MINUTES_BEFORE" default:"30"`
	HTTPPort                string `envconfig:"HTTP_PORT" default:"8084"`
	LogLevel                string `envconfig:"LOG_LEVEL" default:"info"`
}

func Load() (*Config, error) {
	var cfg Config
	if err := envconfig.Process("", &cfg); err != nil {
		return nil, err
	}
	if port := os.Getenv("PORT"); port != "" && os.Getenv("HTTP_PORT") == "" {
		cfg.HTTPPort = port
	}
	return &cfg, nil
}
