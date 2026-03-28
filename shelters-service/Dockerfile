FROM golang:1.23-alpine AS builder
WORKDIR /app
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -ldflags="-s -w" -o /bin/shelters-service ./cmd/shelters

FROM gcr.io/distroless/static-debian12
COPY --from=builder /bin/shelters-service /bin/shelters-service
EXPOSE 8082
ENTRYPOINT ["/bin/shelters-service"]
