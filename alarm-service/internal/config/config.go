package config

import (
	"time"

	"github.com/kelseyhightower/envconfig"
)


type Config struct {
	AlertsAPIBaseURL        string        `envconfig:"ALERTS_API_BASE_URL" default:"https://api.alerts.in.ua"`
	AlertsAPIToken          string        `envconfig:"ALERTS_API_TOKEN" required:"true"`
	AlertsPollInterval      time.Duration `envconfig:"ALERTS_POLL_INTERVAL_SECONDS" default:"15s"`
	RedisAddr               string        `envconfig:"REDIS_ADDR" default:"localhost:6379"`
	RedisPassword           string        `envconfig:"REDIS_PASSWORD"`
	PostgresDSN             string        `envconfig:"POSTGRES_DSN" default:"postgres://oblasti:oblasti_dev@postgres:5432/oblasti"`
	FirebaseCredentialsJSON string        `envconfig:"FIREBASE_CREDENTIALS_JSON" required:"true"`
	HTTPPort                string        `envconfig:"HTTP_PORT" default:"8081"`
	LogLevel                string        `envconfig:"LOG_LEVEL" default:"info"`
}

func Load() (*Config, error) {
	var cfg Config
	return &cfg, envconfig.Process("", &cfg)
}
