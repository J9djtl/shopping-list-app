package repository

import (
	"database/sql"
	"shopping-list/backend/internal/model"
)

type ItemRepository struct {
	db *sql.DB
}

func NewItemRepository(db *sql.DB) *ItemRepository {
	return &ItemRepository{db: db}
}

func (r *ItemRepository) Create(listID, name, category, unit, addedBy string, quantity float64) (*model.Item, error) {
	item := &model.Item{}
	err := r.db.QueryRow(`
		INSERT INTO items (list_id, name, category, quantity, unit, added_by)
		VALUES ($1, $2, $3, $4, $5, $6)
		RETURNING id, list_id, name, category, quantity, unit, is_checked, added_by
	`, listID, name, category, quantity, unit, addedBy).Scan(
		&item.ID, &item.ListID, &item.Name, &item.Category,
		&item.Quantity, &item.Unit, &item.IsChecked, &item.AddedBy,
	)

	// Добавляем в словарь если нет
	if category != "" {
		r.db.Exec(`
			INSERT INTO item_dictionary (name, category)
			VALUES ($1, $2)
			ON CONFLICT (name) DO NOTHING
		`, name, category)
	}

	return item, err
}

func (r *ItemRepository) ToggleCheck(itemID, listID string) (*model.Item, error) {
	item := &model.Item{}
	err := r.db.QueryRow(`
		UPDATE items
		SET is_checked = NOT is_checked
		WHERE id = $1 AND list_id = $2
		RETURNING id, list_id, name, category, quantity, unit, is_checked, added_by
	`, itemID, listID).Scan(
		&item.ID, &item.ListID, &item.Name, &item.Category,
		&item.Quantity, &item.Unit, &item.IsChecked, &item.AddedBy,
	)
	return item, err
}

func (r *ItemRepository) Delete(itemID, listID string) error {
	_, err := r.db.Exec(`
		DELETE FROM items WHERE id = $1 AND list_id = $2
	`, itemID, listID)
	return err
}

func (r *ItemRepository) Update(itemID, listID, name, category, unit string, quantity float64) (*model.Item, error) {
	item := &model.Item{}
	err := r.db.QueryRow(`
		UPDATE items
		SET name = $1, category = $2, quantity = $3, unit = $4
		WHERE id = $5 AND list_id = $6
		RETURNING id, list_id, name, category, quantity, unit, is_checked, added_by
	`, name, category, quantity, unit, itemID, listID).Scan(
		&item.ID, &item.ListID, &item.Name, &item.Category,
		&item.Quantity, &item.Unit, &item.IsChecked, &item.AddedBy,
	)
	return item, err
}

func (r *ItemRepository) Suggest(query string) ([]model.Suggestion, error) {
	rows, err := r.db.Query(`
		SELECT name, category
		FROM item_dictionary
		WHERE name ILIKE $1
		ORDER BY name
		LIMIT 7
	`, "%"+query+"%")
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var items []model.Suggestion
	for rows.Next() {
		var item model.Suggestion
		rows.Scan(&item.Name, &item.Category)
		items = append(items, item)
	}
	return items, nil
}