package curfew

import "time"

type Scope string

const (
	ScopeKyivOblast Scope = "kyiv_oblast"
	ScopeKyivCity   Scope = "kyiv_city"
	ScopeDistrict   Scope = "district"
)

type Curfew struct {
	ID           int64      `json:"id"`
	Title        string     `json:"title"`
	Scope        Scope      `json:"scope"`
	DistrictName string     `json:"district_name,omitempty"`
	StartsAt     time.Time  `json:"starts_at"`
	EndsAt       *time.Time `json:"ends_at"`
	IsActive     bool       `json:"is_active"`
	CreatedBy    string     `json:"created_by"`
	CreatedAt    time.Time  `json:"created_at"`
	UpdatedAt    time.Time  `json:"updated_at"`
}

type CreateRequest struct {
	Title        string     `json:"title"`
	Scope        Scope      `json:"scope"`
	DistrictName string     `json:"district_name"`
	StartsAt     time.Time  `json:"starts_at"`
	EndsAt       *time.Time `json:"ends_at"`
}

func (r *CreateRequest) Validate() error {
	if len(r.Title) < 5 {
		return errorf("title must be at least 5 characters")
	}
	if r.Scope != ScopeKyivOblast && r.Scope != ScopeKyivCity && r.Scope != ScopeDistrict {
		return errorf("invalid scope")
	}
	if r.Scope == ScopeDistrict && r.DistrictName == "" {
		return errorf("district_name required for district scope")
	}
	if r.StartsAt.IsZero() {
		return errorf("starts_at is required")
	}
	return nil
}

type validationError struct{ msg string }

func (e *validationError) Error() string { return e.msg }
func errorf(msg string) error            { return &validationError{msg: msg} }

func IsValidationError(err error) bool {
	_, ok := err.(*validationError)
	return ok
}
