package handler

import (
	"net/http"
	"shopping-list/backend/internal/model"
	"shopping-list/backend/internal/service"

	"github.com/gin-gonic/gin"
)

type ListHandler struct {
	listService *service.ListService
}

func NewListHandler(listService *service.ListService) *ListHandler {
	return &ListHandler{listService: listService}
}

// Получить все списки пользователя
func (h *ListHandler) GetAll(c *gin.Context) {
	userID := c.GetString("user_id")
	lists, err := h.listService.GetAllLists(userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	if lists == nil {
		lists = []model.List{}
	}
	c.JSON(http.StatusOK, gin.H{"lists": lists})
}

// Создать список
func (h *ListHandler) Create(c *gin.Context) {
	userID := c.GetString("user_id")
	var req struct {
		Name string `json:"name" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	list, err := h.listService.CreateList(req.Name, userID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, gin.H{"list": list})
}

// Получить один список с товарами
func (h *ListHandler) GetOne(c *gin.Context) {
	userID := c.GetString("user_id")
	listID := c.Param("id")
	list, err := h.listService.GetList(listID, userID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"list": list})
}

// Удалить список
func (h *ListHandler) Delete(c *gin.Context) {
	userID := c.GetString("user_id")
	listID := c.Param("id")

	deleted, err := h.listService.DeleteList(listID, userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	if deleted {
		c.JSON(http.StatusOK, gin.H{
			"message": "список удалён",
			"action":  "deleted",
		})
	} else {
		c.JSON(http.StatusOK, gin.H{
			"message": "вы покинули список",
			"action":  "left",
		})
	}
}

// Добавить товар в список
func (h *ListHandler) AddItem(c *gin.Context) {
	userID := c.GetString("user_id")
	listID := c.Param("id")
	var req struct {
		Name     string  `json:"name" binding:"required"`
		Category string  `json:"category"`
		Quantity float64 `json:"quantity"`
		Unit     string  `json:"unit"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if req.Quantity == 0 {
		req.Quantity = 1
	}
	item, err := h.listService.AddItem(listID, userID, req.Name, req.Category, req.Unit, req.Quantity)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, gin.H{"item": item})
}

// Отметить товар купленным / не купленным
func (h *ListHandler) ToggleItem(c *gin.Context) {
	userID := c.GetString("user_id")
	listID := c.Param("id")
	itemID := c.Param("item_id")
	item, err := h.listService.ToggleItem(listID, itemID, userID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"item": item})
}

// Удалить товар
func (h *ListHandler) DeleteItem(c *gin.Context) {
	userID := c.GetString("user_id")
	listID := c.Param("id")
	itemID := c.Param("item_id")
	err := h.listService.DeleteItem(listID, itemID, userID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "товар удалён"})
}

// Обновить товар
func (h *ListHandler) UpdateItem(c *gin.Context) {
	userID := c.GetString("user_id")
	listID := c.Param("id")
	itemID := c.Param("item_id")
	var req struct {
		Name     string  `json:"name" binding:"required"`
		Category string  `json:"category"`
		Quantity float64 `json:"quantity"`
		Unit     string  `json:"unit"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	item, err := h.listService.UpdateItem(listID, itemID, userID, req.Name, req.Category, req.Unit, req.Quantity)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"item": item})
}

// Автодополнение товаров
func (h *ListHandler) SuggestItems(c *gin.Context) {
	query := c.Query("q")
	if len(query) < 2 {
		c.JSON(http.StatusOK, gin.H{"suggestions": []model.Suggestion{}})
		return
	}
	items, err := h.listService.SuggestItems(query)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	if items == nil {
		items = []model.Suggestion{}
	}
	c.JSON(http.StatusOK, gin.H{"suggestions": items})
}

// Создать ссылку-приглашение
func (h *ListHandler) CreateInvite(c *gin.Context) {
	userID := c.GetString("user_id")
	listID := c.Param("id")
	token, err := h.listService.GenerateInviteToken(listID, userID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{
		"invite_url": "http://localhost:5173/join/" + token,
		"expires_in": "48 часов",
	})
}

// Вступить по ссылке
func (h *ListHandler) JoinByInvite(c *gin.Context) {
	userID := c.GetString("user_id")
	token := c.Param("token")
	list, err := h.listService.JoinByToken(token, userID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"list": list})
}

func (h *ListHandler) Rename(c *gin.Context) {
	userID := c.GetString("user_id")
	listID := c.Param("id")
	var req struct {
		Name string `json:"name" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	list, err := h.listService.RenameList(listID, userID, req.Name)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"list": list})
}
