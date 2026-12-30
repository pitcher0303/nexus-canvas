#!/bin/sh
set -e

CONTAINER="nexus-s3"
CONF="/etc/garage/garage.toml"

printf "생성할 버킷명 (필수): "
read BUCKET
if [ -z "$BUCKET" ]; then
  echo "❌ 오류: 버킷명은 필수입니다."
  exit 1
fi

printf "연결할 Access Key (비워두면 전용 키 자동 발급): "
read ACCESS_KEY

docker exec "$CONTAINER" /garage -c "$CONF" bucket create "$BUCKET"

if [ -z "$ACCESS_KEY" ]; then
  KEY_NAME="${BUCKET}-key"
  KEY_OUTPUT=$(docker exec "$CONTAINER" /garage -c "$CONF" key create "$KEY_NAME")
  ACCESS_KEY=$(echo "$KEY_OUTPUT" | grep "Key ID:" | awk '{print $3}')
  SECRET_KEY=$(echo "$KEY_OUTPUT" | grep "Secret key:" | awk '{print $3}')
  IS_NEW_KEY=true
else
  IS_NEW_KEY=false
fi

docker exec "$CONTAINER" /garage -c "$CONF" bucket allow --read --write --owner "$BUCKET" --key "$ACCESS_KEY"

echo ""
echo "✅ 버킷 생성 및 권한 연결 완료!"
echo "----------------------------------------"
echo "버킷명     : $BUCKET"
echo "Access Key : $ACCESS_KEY"
if [ "$IS_NEW_KEY" = true ]; then
  echo "Secret Key : $SECRET_KEY"
fi
echo "----------------------------------------"
