package model

import "time"

type AlertType string

const (
	AlertTypeAirRaid           AlertType = "air_raid"
	AlertTypeArtilleryShelling AlertType = "artillery_shelling"
	AlertTypeUrbanFights       AlertType = "urban_fights"
	AlertTypeChemical          AlertType = "chemical"
	AlertTypeNuclear           AlertType = "nuclear"
)

type Alert struct {
	ID                int        `json:"id"`
	LocationTitle     string     `json:"location_title"`
	LocationType      string     `json:"location_type"`
	StartedAt         time.Time  `json:"started_at"`
	FinishedAt        *time.Time `json:"finished_at"`
	UpdatedAt         time.Time  `json:"updated_at"`
	AlertType         AlertType  `json:"alert_type"`
	LocationUID       string     `json:"location_uid"`
	LocationOblast    string     `json:"location_oblast"`
	LocationOblastUID string     `json:"location_oblast_uid"`
	LocationRaion     string     `json:"location_raion"`
	Notes             string     `json:"notes"`
	Calculated        bool       `json:"calculated"`
}

// ActiveAlertsResponse — відповідь від /v2/alerts/active.json
type ActiveAlertsResponse struct {
	Alerts    []Alert   `json:"alerts"`
	Timestamp time.Time `json:"timestamp"`
}

// RegionStatus — зберігається в Redis, ключ alarm:state:{oblast_uid}
type RegionStatus struct {
	OblastUID   string     `json:"oblast_uid"`
	OblastTitle string     `json:"oblast_name"`
	Active      bool       `json:"is_active"`
	AlertType   AlertType  `json:"alert_type,omitempty"`
	Since       *time.Time `json:"started_at,omitempty"`
	UpdatedAt   time.Time  `json:"updated_at"`
}
