#!/bin/bash
echo "Registering User A..."
RES_A=$(curl -s -X POST http://localhost:3000/api/auth/register -H "Content-Type: application/json" -d '{"name":"User A","email":"usera@example.com","password":"password123"}')
TOKEN_A=$(echo $RES_A | jq -r .token)

echo "Registering User B..."
RES_B=$(curl -s -X POST http://localhost:3000/api/auth/register -H "Content-Type: application/json" -d '{"name":"User B","email":"userb@example.com","password":"password123"}')
TOKEN_B=$(echo $RES_B | jq -r .token)

echo "User A creates folder..."
FOLDER_RES=$(curl -s -X POST http://localhost:3000/api/folders -H "Authorization: Bearer $TOKEN_A" -H "Content-Type: application/json" -d '{"name":"User A Folder"}')
FOLDER_ID=$(echo $FOLDER_RES | jq -r ._id)
echo "Folder created: $FOLDER_ID"

echo "User B attempts to get User A's folder..."
curl -s -X GET http://localhost:3000/api/folders/$FOLDER_ID -H "Authorization: Bearer $TOKEN_B" | jq

echo "Registering User C (Empty Account)..."
RES_C=$(curl -s -X POST http://localhost:3000/api/auth/register -H "Content-Type: application/json" -d '{"name":"User C","email":"userc@example.com","password":"password123"}')
TOKEN_C=$(echo $RES_C | jq -r .token)

echo "User C Storage Summary:"
curl -s -X GET http://localhost:3000/api/storage/summary -H "Authorization: Bearer $TOKEN_C" | jq

echo "User C Files:"
curl -s -X GET http://localhost:3000/api/files -H "Authorization: Bearer $TOKEN_C" | jq

