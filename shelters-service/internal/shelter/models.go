package shelter

import "time"

type Type string

const (
	TypeMetro       Type = "metro"
	TypeBasement    Type = "basement"
	TypeCivilDefense Type = "civil_defense"
	TypeUnderpass   Type = "underpass"
)

type Shelter struct {
	ID         int64     `json:"id"`
	Name       string    `json:"name"`
	Address    string    `json:"address"`
	Type       Type      `json:"type"`
	Capacity   *int      `json:"capacity,omitempty"`
	Accessible bool      `json:"accessible"`
	Phone      string    `json:"phone,omitempty"`
	Notes      string    `json:"notes,omitempty"`
	Verified   bool      `json:"verified"`
	Longitude  float64   `json:"longitude"`
	Latitude   float64   `json:"latitude"`
	CreatedAt  time.Time `json:"created_at"`
	UpdatedAt  time.Time `json:"updated_at"`
}

type NearbyResult struct {
	Shelter
	DistanceMeters float64 `json:"distance_meters"`
}

type NearbyQuery struct {
	Longitude    float64
	Latitude     float64
	RadiusMeters int
	Limit        int
}

type ListQuery struct {
	Type       string
	Accessible *bool
	District   string
	Limit      int
	Offset     int
}
