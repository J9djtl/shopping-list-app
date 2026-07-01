package service

import (
	"crypto/rand"
	"encoding/hex"
	"errors"
	"shopping-list/backend/internal/model"
	"shopping-list/backend/internal/repository"
	"time"
)

type ListService struct {
	listRepo *repository.ListRepository
	itemRepo *repository.ItemRepository
	db       interface{ Exec(string, ...interface{}) (interface{}, error) }
}

func NewListService(listRepo *repository.ListRepository, itemRepo *repository.ItemRepository) *ListService {
	return &ListService{listRepo: listRepo, itemRepo: itemRepo}
}

func (s *ListService) CreateList(name, ownerID string) (*model.List, error) {
	if name == "" {
		return nil, errors.New("название списка не может быть пустым")
	}
	return s.listRepo.Create(name, ownerID)
}

func (s *ListService) GetAllLists(userID string) ([]model.List, error) {
	return s.listRepo.GetAllByUserID(userID)
}

func (s *ListService) GetList(listID, userID string) (*model.List, error) {
	list, err := s.listRepo.GetByID(listID, userID)
	if err != nil {
		return nil, err
	}
	if list == nil {
		return nil, errors.New("список не найден")
	}
	return list, nil
}

func (s *ListService) DeleteList(listID, userID string) (bool, error) {
	ownerID, err := s.listRepo.GetOwnerID(listID)
	if err != nil {
		return false, err
	}

	if ownerID == userID {
		// Владелец — удаляем список полностью
		return true, s.listRepo.Delete(listID, userID)
	}

	// Участник — просто покидаем список
	return false, s.listRepo.Leave(listID, userID)
}

func (s *ListService) AddItem(listID, userID, name, category, unit string, quantity float64) (*model.Item, error) {
	if !s.listRepo.IsMember(listID, userID) {
		return nil, errors.New("нет доступа к списку")
	}
	return s.itemRepo.Create(listID, name, category, unit, userID, quantity)
}

func (s *ListService) ToggleItem(listID, itemID, userID string) (*model.Item, error) {
	if !s.listRepo.IsMember(listID, userID) {
		return nil, errors.New("нет доступа к списку")
	}
	return s.itemRepo.ToggleCheck(itemID, listID)
}

func (s *ListService) DeleteItem(listID, itemID, userID string) error {
	if !s.listRepo.IsMember(listID, userID) {
		return errors.New("нет доступа к списку")
	}
	return s.itemRepo.Delete(itemID, listID)
}

func (s *ListService) UpdateItem(listID, itemID, userID, name, category, unit string, quantity float64) (*model.Item, error) {
	if !s.listRepo.IsMember(listID, userID) {
		return nil, errors.New("нет доступа к списку")
	}
	return s.itemRepo.Update(itemID, listID, name, category, unit, quantity)
}

func (s *ListService) SuggestItems(query string) ([]model.Suggestion, error) {
	return s.itemRepo.Suggest(query)
}

func (s *ListService) GenerateInviteToken(listID, userID string) (string, error) {
	if !s.listRepo.IsMember(listID, userID) {
		return "", errors.New("нет доступа к списку")
	}

	// Генерируем случайный токен
	bytes := make([]byte, 16)
	rand.Read(bytes)
	token := hex.EncodeToString(bytes)

	// Сохраняем токен в БД
	_, err := s.listRepo.SaveInviteToken(token, listID, time.Now().Add(48*time.Hour))
	if err != nil {
		return "", err
	}
	return token, nil
}

func (s *ListService) JoinByToken(token, userID string) (*model.List, error) {
	listID, err := s.listRepo.GetListIDByToken(token)
	if err != nil || listID == "" {
		return nil, errors.New("ссылка недействительна или истекла")
	}

	// Добавляем пользователя в участники
	s.listRepo.AddMember(listID, userID)

	return s.listRepo.GetByID(listID, userID)
}

func (s *ListService) RenameList(listID, userID, newName string) (*model.List, error) {
	if newName == "" {
		return nil, errors.New("название не может быть пустым")
	}
	return s.listRepo.Rename(listID, userID, newName)
}