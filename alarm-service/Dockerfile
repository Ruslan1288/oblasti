FROM golang:1.23-alpine AS builder
WORKDIR /app
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -ldflags="-s -w" -o /bin/alarm-service ./cmd/alarm

FROM gcr.io/distroless/static-debian12
COPY --from=builder /bin/alarm-service /bin/alarm-service
EXPOSE 8081
ENTRYPOINT ["/bin/alarm-service"]
