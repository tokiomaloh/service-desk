# Этап сборки React
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

# Этап раздачи через Nginx
FROM nginx:alpine
# Копируем наш конфиг Nginx
COPY nginx.conf /etc/nginx/conf.d/default.conf
# Копируем собранные файлы React
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]