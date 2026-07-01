import time
import unittest
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.chrome.options import Options


class TestShoppingList(unittest.TestCase):

    def setUp(self):
        """Запускается перед каждым тестом — открывает браузер"""
        options = Options()
        options.add_argument("--start-maximized")  # открыть на весь экран
        service = Service("C:\\gogo\\shopping-list\\test\\chromedriver.exe")
        self.driver = webdriver.Chrome(service=service, options=options)
        self.wait = WebDriverWait(self.driver, 10)

    def tearDown(self):
        """Запускается после каждого теста — закрывает браузер"""
        time.sleep(1)
        self.driver.quit()

    def login(self):
        """Вспомогательный метод — войти в аккаунт"""
        self.driver.get("http://localhost:5173")
        time.sleep(1)

        # Вводим email
        email_input = self.wait.until(
            EC.presence_of_element_located((By.XPATH, "//input[@placeholder='your@email.com']"))
        )
        email_input.send_keys("name@mail.ru")

        # Вводим пароль
        password_input = self.driver.find_element(
            By.XPATH, "//input[@placeholder='Минимум 8 символов']"
        )
        password_input.send_keys("gumhubpull")

        # Нажимаем Войти
        login_btn = self.driver.find_element(
            By.XPATH, "//button[.//span[contains(text(),'Войти')]]"
        )
        login_btn.click()
        time.sleep(1.5)

    def test_create_list_and_add_item(self):
        """
        Сценарий — создание списка, добавление товара,
        отметка купленого и удаление списка.
        """
        
        # ── Шаг 1: Войти в аккаунт ──────────────────────────────────
        self.login()
        print("✓ Шаг 1: Вход выполнен")

        # ── Шаг 2: Нажать «Новый список» ────────────────────────────
        new_list_btn = self.wait.until(
            EC.element_to_be_clickable(
                (By.XPATH, "//button[.//span[contains(text(),'Новый список')]]")
            )
        )
        new_list_btn.click()
        time.sleep(0.5)
        print("✓ Шаг 2: Нажата кнопка «Новый список»")

        # ── Шаг 3: Ввести название списка ───────────────────────────
        name_input = self.wait.until(
            EC.presence_of_element_located(
                (By.XPATH, "//input[@placeholder='Продукты на неделю']")
            )
        )
        name_input.send_keys("Тестовый список")
        time.sleep(0.3)

        create_btn = self.driver.find_element(
            By.XPATH, "//button[.//span[contains(text(),'Создать')]]"
        )
        create_btn.click()
        time.sleep(1)
        print("✓ Шаг 3: Список «Тестовый список» создан")

        # ── Шаг 4: Ввести название товара вручную ───────────────────
        item_input = self.wait.until(
            EC.presence_of_element_located(
                (By.XPATH, "//input[@placeholder='Начните вводить...']")
            )
        )
        item_input.send_keys("Молоко")
        time.sleep(0.5)
        print("✓ Шаг 4: Введено «Молоко» в поле товара")

        # ── Шаг 5: Нажать кнопку «Добавить» ─────────────────────────
        add_btn = self.driver.find_element(
            By.XPATH, "//button[.//span[contains(text(),'Добавить')]]"
        )
        add_btn.click()
        time.sleep(1)
        print("✓ Шаг 5: Нажата кнопка «Добавить»")

        # ── Шаг 6: Проверить что товар появился в списке ─────────────
        item_in_list = self.wait.until(
            EC.presence_of_element_located(
                (By.XPATH, "//p[contains(text(),'Молоко')] | //span[contains(text(),'Молоко')]")
            )
        )
        self.assertIsNotNone(item_in_list, "Товар 'Молоко' не найден в списке!")
        print("✓ Шаг 6: Товар «Молоко» появился в списке")

        # ── Шаг 7: Найти чекбокс товара и нажать ────────────────────
        checkbox = self.wait.until(
            EC.element_to_be_clickable(
                (By.XPATH, "//input[@type='checkbox']")
            )
        )
        checkbox.click()
        time.sleep(0.5)
        print("✓ Шаг 7: Чекбокс нажат")

        # ── Шаг 8: Проверить что товар перечёркнут ───────────────────
        checked_item = self.wait.until(
            EC.presence_of_element_located(
                (By.XPATH, "//*[contains(@style,'line-through') or contains(@class,'done')]")
            )
        )
        self.assertIsNotNone(checked_item, "Товар не отмечен как купленный!")
        print("✓ Шаг 8: Товар отмечен как купленный — текст перечёркнут")

        # ── Шаг 9: Найти кнопку удаления списка (иконка корзины) ────
        delete_btn = self.wait.until(
            EC.element_to_be_clickable(
                (By.XPATH, "//button[.//*[contains(@class, 'tabler-icon-trash')]]")
            )
        )
        delete_btn.click()
        print("✓ Шаг 9: Нажата кнопка удаления списка")
        
        # ── Шаг 10: Подтвердить удаление в диалоге (alert) ──────────
        # Ждём появления alert
        time.sleep(0.5)  # Небольшая пауза перед обработкой alert
        alert = self.driver.switch_to.alert
        print(f"Текст alert: {alert.text}")  # Выводим текст для отладки
        alert.accept()  # Подтверждаем удаление
        time.sleep(1)
        print("✓ Шаг 10: Удаление подтверждено")

        print("\nТЕСТ ПРОЙДЕН: создание списка и добавление товара работают корректно")


if __name__ == "__main__":
    unittest.main(verbosity=2)
