#!/bin/sh
set -e

CONTAINER="nexus-s3"
CONF="/etc/garage/garage.toml"

printf "생성할 키 이름 (예: loki-key): "
read KEY_NAME
if [ -z "$KEY_NAME" ]; then
  echo "❌ 오류: 키 이름은 필수입니다."
  exit 1
fi

KEY_OUTPUT=$(docker exec "$CONTAINER" /garage -c "$CONF" key create "$KEY_NAME")
ACCESS_KEY=$(echo "$KEY_OUTPUT" | grep "Key ID:" | awk '{print $3}')
SECRET_KEY=$(echo "$KEY_OUTPUT" | grep "Secret key:" | awk '{print $3}')

echo ""
echo "✅ 키 발급 완료!"
echo "----------------------------------------"
echo "키 이름    : $KEY_NAME"
echo "Access Key : $ACCESS_KEY"
echo "Secret Key : $SECRET_KEY"
echo "----------------------------------------"
