package model

import "time"

type User struct {
	ID        string    `json:"id"`
	Email     string    `json:"email"`
	Password  string    `json:"-"`
	Name      string    `json:"name"`
	CreatedAt time.Time `json:"created_at"`
}

type List struct {
	ID        string    `json:"id"`
	Name      string    `json:"name"`
	OwnerID   string    `json:"owner_id"`
	Items     []Item    `json:"items,omitempty"`
	Members   []Member  `json:"members,omitempty"`
	CreatedAt time.Time `json:"created_at"`
}

type Member struct {
	UserID string `json:"user_id"`
	Name   string `json:"name"`
	Role   string `json:"role"`
}

type Item struct {
	ID        string   `json:"id"`
	ListID    string   `json:"list_id"`
	Name      string   `json:"name"`
	Category  string   `json:"category"`
	Quantity  float64  `json:"quantity"`
	Unit      string   `json:"unit"`
	IsChecked bool     `json:"is_checked"`
	AddedBy   string   `json:"added_by"`
}

type Recipe struct {
	ID          string       `json:"id"`
	UserID      string       `json:"user_id"`
	Name        string       `json:"name"`
	Ingredients []Ingredient `json:"ingredients"`
}

type Ingredient struct {
	ID       string  `json:"id"`
	RecipeID string  `json:"recipe_id"`
	Name     string  `json:"name"`
	Quantity float64 `json:"quantity"`
	Unit     string  `json:"unit"`
}

type InviteToken struct {
	Token     string    `json:"token"`
	ListID    string    `json:"list_id"`
	ExpiresAt time.Time `json:"expires_at"`
}

type Suggestion struct {
	Name     string `json:"name"`
	Category string `json:"category"`
}