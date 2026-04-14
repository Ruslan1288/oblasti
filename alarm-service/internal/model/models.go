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

func AlertTypeFromInt(at int) AlertType {
	switch at {
	case 1:
		return AlertTypeAirRaid
	case 2:
		return AlertTypeArtilleryShelling
	case 3:
		return AlertTypeUrbanFights
	case 4:
		return AlertTypeChemical
	case 5:
		return AlertTypeNuclear
	default:
		return AlertTypeAirRaid
	}
}

// Alert — структура відповіді від alerts.in.ua /v2/alerts/active.json
// API повертає скорочені поля: n=назва, t=тип локації, s=початок, u=оновлення, luid=uid
type Alert struct {
	ID           int    `json:"i"`
	LocationName string `json:"n"`    // назва локації
	LocationType string `json:"t"`    // "o"=область, "h"=громада, "r"=район
	StartedAt    int64  `json:"s"`    // unix timestamp
	UpdatedAt    int64  `json:"u"`    // unix timestamp
	AlertTypeInt int    `json:"at"`   // 1=повітряна, 2=артилерія, 3=вуличні бої, 4=хімічна, 5=ядерна
	LocationUID  int    `json:"luid"` // uid локації
	OblastName   string `json:"lo"`   // назва батьківської області (для громад)
	RaionName    string `json:"lr"`   // район
	RaionUID     int    `json:"lruid"`
	Notes        string `json:"nt"`
	Source       int    `json:"src"`
}

// ActiveAlertsResponse — відповідь від /v2/alerts/active.json
type ActiveAlertsResponse struct {
	Alerts []Alert `json:"alerts"`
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

// HistoryEntry — знімок активних областей в момент зміни стану
type HistoryEntry struct {
	Timestamp     time.Time `json:"timestamp"`
	ActiveOblasts []string  `json:"active_oblasts"` // назви активних областей
}

// AlarmEvent — окрема подія тривога/відбій по одній області
type AlarmEvent struct {
	ID         int       `json:"id"`
	OblastUID  string    `json:"oblast_uid"`
	OblastName string    `json:"oblast_name"`
	EventType  string    `json:"event_type"` // "alarm" | "allclear"
	OccurredAt time.Time `json:"occurred_at"`
}

// DistrictStatus — тривога на рівні громади/міста
type DistrictStatus struct {
	DistrictUID  string    `json:"district_uid"`
	DistrictName string    `json:"district_name"`
	OblastName   string    `json:"oblast_name"`
	RaionName    string    `json:"raion_name,omitempty"`
	AlertType    AlertType `json:"alert_type"`
	Since        time.Time `json:"started_at"`
}
