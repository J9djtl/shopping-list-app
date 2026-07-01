package main

import (
	"log"
	"shopping-list/backend/internal/config"
	"shopping-list/backend/internal/handler"
	"shopping-list/backend/internal/middleware"
	"shopping-list/backend/internal/repository"
	"shopping-list/backend/internal/service"

	"github.com/gin-gonic/gin"
)

func main() {
	cfg := config.Load()
	db := config.ConnectDB()
	defer db.Close()

	// Репозитории
	userRepo := repository.NewUserRepository(db)
	listRepo := repository.NewListRepository(db)
	itemRepo := repository.NewItemRepository(db)

	// Сервисы
	authService := service.NewAuthService(userRepo, cfg.JWTSecret)
	listService := service.NewListService(listRepo, itemRepo)

	// Обработчики
	authHandler := handler.NewAuthHandler(authService)
	listHandler := handler.NewListHandler(listService)

	r := gin.Default()

	// CORS
	r.Use(func(c *gin.Context) {
		c.Header("Access-Control-Allow-Origin", "*")
		c.Header("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
		c.Header("Access-Control-Allow-Headers", "Content-Type, Authorization")
		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(204)
			return
		}
		c.Next()
	})

	api := r.Group("/api")

	// Публичные маршруты
	api.POST("/auth/register", authHandler.Register)
	api.POST("/auth/login", authHandler.Login)

	// Защищённые маршруты
	auth := middleware.AuthMiddleware(authService)
	protected := api.Group("/")
	protected.Use(auth)
	{
		// Профиль
		protected.GET("/me", func(c *gin.Context) {
			userID := c.GetString("user_id")
			c.JSON(200, gin.H{"user_id": userID})
		})

		// Автодополнение
		protected.GET("/items/suggest", listHandler.SuggestItems)

		// Списки
		protected.GET("/lists", listHandler.GetAll)
		protected.POST("/lists", listHandler.Create)
		protected.GET("/lists/:id", listHandler.GetOne)
		protected.DELETE("/lists/:id", listHandler.Delete)
		protected.PATCH("/lists/:id/rename", listHandler.Rename)

		// Товары в списке
		protected.POST("/lists/:id/items", listHandler.AddItem)
		protected.PATCH("/lists/:id/items/:item_id/toggle", listHandler.ToggleItem)
		protected.PUT("/lists/:id/items/:item_id", listHandler.UpdateItem)
		protected.DELETE("/lists/:id/items/:item_id", listHandler.DeleteItem)

		// Совместный доступ
		protected.POST("/lists/:id/invite", listHandler.CreateInvite)
		protected.POST("/lists/join/:token", listHandler.JoinByInvite)
	}

	log.Printf("🚀 Сервер запущен на порту %s", cfg.Port)
	r.Run(":" + cfg.Port)
}