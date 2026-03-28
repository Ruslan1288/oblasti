package config

import "github.com/kelseyhightower/envconfig"

type Config struct {
	DatabaseURL          string `envconfig:"DATABASE_URL" required:"true"`
	HTTPPort             string `envconfig:"HTTP_PORT" default:"8082"`
	LogLevel             string `envconfig:"LOG_LEVEL" default:"info"`
	GeoJSONCacheTTLSecs  int    `envconfig:"GEOJSON_CACHE_TTL_SECONDS" default:"3600"`
}

func Load() (*Config, error) {
	var cfg Config
	return &cfg, envconfig.Process("", &cfg)
}
