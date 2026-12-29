from datetime import datetime, timedelta, timezone
import jwt
from pwdlib import PasswordHash
from fastapi import Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from .config import settings
from .db import db
from .models import User

passwords = PasswordHash.recommended()
oauth = OAuth2PasswordBearer(tokenUrl='/api/v1/auth/login')

def token(user):
    return jwt.encode({'sub': str(user.id), 'exp': datetime.now(timezone.utc) + timedelta(hours=1)}, settings.jwt_secret, algorithm='HS256')

def current(token: str = Depends(oauth), s: Session = Depends(db)):
    try:
        payload = jwt.decode(token, settings.jwt_secret, algorithms=['HS256'], options={'require':['sub','exp']})
        user = s.get(User, int(payload['sub']))
    except (jwt.InvalidTokenError, ValueError, TypeError):
        user = None
    if not user:
        raise HTTPException(401, 'Invalid or expired token')
    return user

def require(user, *roles):
    if user.role not in roles:
        raise HTTPException(403, 'Insufficient permissions')
