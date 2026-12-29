"""Development bootstrap only. Run from the backend root."""
import getpass
from sqlalchemy import select
from .db import Base, engine, Session
from .models import User
from .security import passwords

def main():
    Base.metadata.create_all(engine)
    with Session() as s:
        if s.scalar(select(User).where(User.role == 'TECHNICAL_ADMIN')):
            print('Technical administrator already exists.'); return
        username=input('Technical admin username: ').strip()
        if len(username)<3: raise ValueError('Username must be at least 3 characters')
        password=getpass.getpass('Password (at least 12 characters): ')
        if len(password)<12: raise ValueError('Password too short')
        if password!=getpass.getpass('Confirm password: '): raise ValueError('Passwords do not match')
        s.add(User(username=username,password_hash=passwords.hash(password),role='TECHNICAL_ADMIN'))
        s.commit()
        print('Database initialized and technical administrator created.')

if __name__ == '__main__': main()
