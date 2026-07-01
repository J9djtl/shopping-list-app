package repository

import (
	"database/sql"
	"shopping-list/backend/internal/model"
	"time"
	"errors"
)

type ListRepository struct {
	db *sql.DB
}

func NewListRepository(db *sql.DB) *ListRepository {
	return &ListRepository{db: db}
}

func (r *ListRepository) Create(name, ownerID string) (*model.List, error) {
	list := &model.List{}
	query := `
		INSERT INTO lists (name, owner_id)
		VALUES ($1, $2)
		RETURNING id, name, owner_id, created_at
	`
	err := r.db.QueryRow(query, name, ownerID).Scan(
		&list.ID, &list.Name, &list.OwnerID, &list.CreatedAt,
	)
	if err != nil {
		return nil, err
	}

	// Добавляем владельца как участника
	_, err = r.db.Exec(`
		INSERT INTO list_members (list_id, user_id, role)
		VALUES ($1, $2, 'owner')
	`, list.ID, ownerID)

	return list, err
}

func (r *ListRepository) GetAllByUserID(userID string) ([]model.List, error) {
	query := `
		SELECT l.id, l.name, l.owner_id, l.created_at,
		       COUNT(i.id) as item_count
		FROM lists l
		JOIN list_members lm ON l.id = lm.list_id
		LEFT JOIN items i ON l.id = i.list_id
		WHERE lm.user_id = $1
		GROUP BY l.id, l.name, l.owner_id, l.created_at
		ORDER BY l.created_at DESC
	`
	rows, err := r.db.Query(query, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var lists []model.List
	for rows.Next() {
		var l model.List
		var itemCount int
		err := rows.Scan(&l.ID, &l.Name, &l.OwnerID, &l.CreatedAt, &itemCount)
		if err != nil {
			return nil, err
		}
		// Создаём пустой слайс нужной длины чтобы фронтенд знал количество
		l.Items = make([]model.Item, itemCount)
		lists = append(lists, l)
	}
	return lists, nil
}

func (r *ListRepository) GetByID(listID, userID string) (*model.List, error) {
	// Проверяем что пользователь — участник списка
	var count int
	err := r.db.QueryRow(`
		SELECT COUNT(*) FROM list_members
		WHERE list_id = $1 AND user_id = $2
	`, listID, userID).Scan(&count)
	if err != nil || count == 0 {
		return nil, nil
	}

	list := &model.List{}
	err = r.db.QueryRow(`
		SELECT id, name, owner_id, created_at
		FROM lists WHERE id = $1
	`, listID).Scan(&list.ID, &list.Name, &list.OwnerID, &list.CreatedAt)
	if err != nil {
		return nil, err
	}

	// Загружаем товары
	list.Items, err = r.GetItems(listID)
	if err != nil {
		return nil, err
	}

	// Загружаем участников
	list.Members, err = r.GetMembers(listID)
	return list, err
}

func (r *ListRepository) Delete(listID, userID string) error {
	_, err := r.db.Exec(`
		DELETE FROM lists
		WHERE id = $1 AND owner_id = $2
	`, listID, userID)
	return err
}

func (r *ListRepository) GetItems(listID string) ([]model.Item, error) {
	rows, err := r.db.Query(`
		SELECT id, list_id, name, category, quantity, unit, is_checked, added_by
		FROM items
		WHERE list_id = $1
		ORDER BY category, name
	`, listID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var items []model.Item
	for rows.Next() {
		var item model.Item
		err := rows.Scan(
			&item.ID, &item.ListID, &item.Name, &item.Category,
			&item.Quantity, &item.Unit, &item.IsChecked, &item.AddedBy,
		)
		if err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	return items, nil
}

func (r *ListRepository) GetMembers(listID string) ([]model.Member, error) {
	rows, err := r.db.Query(`
		SELECT u.id, u.name, lm.role
		FROM list_members lm
		JOIN users u ON u.id = lm.user_id
		WHERE lm.list_id = $1
	`, listID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var members []model.Member
	for rows.Next() {
		var m model.Member
		err := rows.Scan(&m.UserID, &m.Name, &m.Role)
		if err != nil {
			return nil, err
		}
		members = append(members, m)
	}
	return members, nil
}

func (r *ListRepository) IsMember(listID, userID string) bool {
	var count int
	r.db.QueryRow(`
		SELECT COUNT(*) FROM list_members
		WHERE list_id = $1 AND user_id = $2
	`, listID, userID).Scan(&count)
	return count > 0
}

func (r *ListRepository) SaveInviteToken(token, listID string, expiresAt time.Time) (*model.InviteToken, error) {
	_, err := r.db.Exec(`
		INSERT INTO invite_tokens (token, list_id, expires_at)
		VALUES ($1, $2, $3)
	`, token, listID, expiresAt)
	return &model.InviteToken{Token: token, ListID: listID, ExpiresAt: expiresAt}, err
}

func (r *ListRepository) GetListIDByToken(token string) (string, error) {
	var listID string
	err := r.db.QueryRow(`
		SELECT list_id FROM invite_tokens
		WHERE token = $1 AND expires_at > NOW()
	`, token).Scan(&listID)
	if err == sql.ErrNoRows {
		return "", nil
	}
	return listID, err
}

func (r *ListRepository) AddMember(listID, userID string) error {
	_, err := r.db.Exec(`
		INSERT INTO list_members (list_id, user_id, role)
		VALUES ($1, $2, 'member')
		ON CONFLICT DO NOTHING
	`, listID, userID)
	return err
}

func (r *ListRepository) Rename(listID, userID, newName string) (*model.List, error) {
	list := &model.List{}
	err := r.db.QueryRow(`
		UPDATE lists
		SET name = $1
		WHERE id = $2 AND owner_id = $3
		RETURNING id, name, owner_id, created_at
	`, newName, listID, userID).Scan(
		&list.ID, &list.Name, &list.OwnerID, &list.CreatedAt,
	)
	if err == sql.ErrNoRows {
		return nil, errors.New("список не найден или нет прав")
	}
	return list, err
}

func (r *ListRepository) GetOwnerID(listID string) (string, error) {
	var ownerID string
	err := r.db.QueryRow(`
		SELECT owner_id FROM lists WHERE id = $1
	`, listID).Scan(&ownerID)
	return ownerID, err
}

func (r *ListRepository) Leave(listID, userID string) error {
	_, err := r.db.Exec(`
		DELETE FROM list_members
		WHERE list_id = $1 AND user_id = $2
	`, listID, userID)
	return err
}