import base64
import hashlib
import hmac
import json
import time
from functools import wraps
from django.conf import settings
from django.http import JsonResponse
from .models import UserProfile

SECRET_KEY = settings.SECRET_KEY.encode('utf-8')

def base64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).decode('utf-8').rstrip('=')

def base64url_decode(data: str) -> bytes:
    padding = '=' * (4 - len(data) % 4)
    return base64.urlsafe_b64decode((data + padding).encode('utf-8'))

def encode_token(payload: dict) -> str:
    header = {"alg": "HS256", "typ": "JWT"}
    header_b64 = base64url_encode(json.dumps(header).encode('utf-8'))
    
    # Ensure expiration is in payload (default 24 hours)
    if 'exp' not in payload:
        payload['exp'] = int(time.time()) + 86400
        
    payload_b64 = base64url_encode(json.dumps(payload).encode('utf-8'))
    
    message = f"{header_b64}.{payload_b64}".encode('utf-8')
    signature = hmac.new(SECRET_KEY, message, hashlib.sha256).digest()
    signature_b64 = base64url_encode(signature)
    
    return f"{header_b64}.{payload_b64}.{signature_b64}"

def decode_token(token: str) -> dict:
    try:
        parts = token.split('.')
        if len(parts) != 3:
            raise ValueError("Invalid token format")
            
        header_b64, payload_b64, signature_b64 = parts
        
        # Verify signature
        message = f"{header_b64}.{payload_b64}".encode('utf-8')
        expected_signature = hmac.new(SECRET_KEY, message, hashlib.sha256).digest()
        expected_signature_b64 = base64url_encode(expected_signature)
        
        if not hmac.compare_digest(signature_b64, expected_signature_b64):
            raise ValueError("Signature verification failed")
            
        payload = json.loads(base64url_decode(payload_b64).decode('utf-8'))
        
        # Check expiration
        if 'exp' in payload and time.time() > payload['exp']:
            raise ValueError("Token has expired")
            
        return payload
    except Exception as e:
        raise ValueError(f"Invalid token: {str(e)}")

def jwt_required(view_func):
    @wraps(view_func)
    def wrapped_view(request, *args, **kwargs):
        auth_header = request.headers.get('Authorization', '')
        if not auth_header.startswith('Bearer '):
            return JsonResponse({'error': 'Authorization token required (Bearer)'}, status=401)
            
        token = auth_header.split(' ')[1]
        try:
            payload = decode_token(token)
            username = payload.get('username')
            if not username:
                return JsonResponse({'error': 'Invalid token payload'}, status=401)
                
            try:
                request.user_profile = UserProfile.objects.get(username=username)
            except UserProfile.DoesNotExist:
                return JsonResponse({'error': 'User not found'}, status=401)
                
        except ValueError as e:
            return JsonResponse({'error': str(e)}, status=401)
            
        return view_func(request, *args, **kwargs)
    return wrapped_view

def admin_required(view_func):
    @wraps(view_func)
    @jwt_required
    def wrapped_view(request, *args, **kwargs):
        if not getattr(request.user_profile, 'is_admin', False):
            return JsonResponse({'error': 'Admin privileges required'}, status=403)
        return view_func(request, *args, **kwargs)
    return wrapped_view

