.PHONY: up down infra logs build tidy

# Піднімаємо тільки інфраструктуру (PostgreSQL + Redis)
infra:
	docker-compose up -d postgres redis
	@echo "Waiting for postgres..." && sleep 3
	@docker-compose exec postgres pg_isready -U oblasti && echo "Postgres is ready"

# Піднімаємо всі сервіси
up:
	docker-compose up -d

# Піднімаємо з логами (без -d)
up-logs:
	docker-compose up

# Зупиняємо все
down:
	docker-compose down

# Логи конкретного сервісу: make logs s=alarm-service
logs:
	docker-compose logs -f $(s)

# Build всіх образів
build:
	docker-compose build

# Go tidy для всіх сервісів
tidy:
	cd alarm-service && go mod tidy
	cd shelters-service && go mod tidy
	cd curfew-service && go mod tidy

# Встановити npm залежності для outage-service
npm-install:
	cd outage-service && npm install

# Локальна збірка Go сервісів (без Docker)
build-local:
	cd alarm-service && go build ./...
	cd shelters-service && go build ./...
	cd curfew-service && go build ./...
	cd outage-service && npm run build

# Перевірка стану всіх сервісів
health:
	@curl -sf http://localhost:8081/health && echo " [alarm] OK" || echo " [alarm] FAIL"
	@curl -sf http://localhost:8082/health && echo " [shelters] OK" || echo " [shelters] FAIL"
	@curl -sf http://localhost:8083/health && echo " [outage] OK" || echo " [outage] FAIL"
	@curl -sf http://localhost:8084/health && echo " [curfew] OK" || echo " [curfew] FAIL"
