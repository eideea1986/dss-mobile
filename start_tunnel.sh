#!/bin/bash

# Port to clean
PORT=8081
fuser -k $PORT/tcp 2>/dev/null

cd /opt/mobile-app

# Start expo with tunnel
# Start expo with tunnel and reset cache
npm install
npx expo start --tunnel --clear > /tmp/expo_stream.log 2>&1 &
EXPO_PID=$!

echo "Waiting for ngrok to initialize..."
while true; do
    PUBLIC_URL=$(curl -s http://localhost:4040/api/tunnels | grep -o 'http://[a-zA-Z0-9.-]\+\.exp\.direct' | head -n 1)
    if [ ! -z "$PUBLIC_URL" ]; then
        # Convert http:// to exp://
        FINAL_URL=${PUBLIC_URL/http:\/\//exp:\/\/}
        echo "Found Tunnel URL: $FINAL_URL"
        
        # Post to Dispatch Backend (using a simple data string to avoid JSON parsing issues if they persist)
        curl -s -X POST -H "Content-Type: application/json" -d "{\"url\":\"$FINAL_URL\"}" http://localhost:8091/api/system/mobile-url
        break
    fi
    if ! kill -0 $EXPO_PID 2>/dev/null; then
        echo "Expo process died. Check /tmp/expo_stream.log"
        exit 1
    fi
    sleep 2
done

wait $EXPO_PID
