#!/bin/sh
set -e

CONTAINER="nexus-s3"
CONF="/etc/garage/garage.toml"

echo "1. Node ID 조회 중..."
NODE_ID=$(docker exec "$CONTAINER" /garage -c "$CONF" node id -q | cut -d'@' -f1)
echo "   -> 조회된 Node ID: $NODE_ID"

echo "2. 레이아웃 상태 확인 및 적용 중..."
if docker exec "$CONTAINER" /garage -c "$CONF" status | grep -q "NO ROLE ASSIGNED"; then
  docker exec "$CONTAINER" /garage -c "$CONF" layout assign -z local -c 100G "$NODE_ID"
  docker exec "$CONTAINER" /garage -c "$CONF" layout apply --version 1
  echo "   -> 레이아웃 적용 완료"
else
  echo "   -> 이미 레이아웃이 적용되어 있습니다. 건너뜁니다."
fi

echo "3. 초기 서비스 키 및 버킷 자동 생성 중..."
if [ -n "$INIT_BUCKET_NAME" ] && [ -n "$INIT_ACCESS_KEY" ] && [ -n "$INIT_SECRET_KEY" ]; then
  KEY_NAME="${INIT_KEY_NAME:-${INIT_BUCKET_NAME}-key}"

  if ! docker exec "$CONTAINER" /garage -c "$CONF" key list | grep -q "$INIT_ACCESS_KEY"; then
    docker exec "$CONTAINER" /garage -c "$CONF" key import --yes -n "$KEY_NAME" "$INIT_ACCESS_KEY" "$INIT_SECRET_KEY"
    echo "   -> 키 등록 완료 ($KEY_NAME)"
  else
    echo "   -> 이미 키가 등록되어 있습니다."
  fi

  if ! docker exec "$CONTAINER" /garage -c "$CONF" bucket list | grep -q "$INIT_BUCKET_NAME"; then
    docker exec "$CONTAINER" /garage -c "$CONF" bucket create "$INIT_BUCKET_NAME"
    echo "   -> 버킷 생성 완료 ($INIT_BUCKET_NAME)"
  else
    echo "   -> 이미 버킷이 존재합니다 ($INIT_BUCKET_NAME)."
  fi

  docker exec "$CONTAINER" /garage -c "$CONF" bucket allow --read --write --owner "$INIT_BUCKET_NAME" --key "$INIT_ACCESS_KEY"
  echo "   -> 버킷 권한 연결 완료"
fi

echo "✅ Garage 전체 초기화가 완료되었습니다!"
