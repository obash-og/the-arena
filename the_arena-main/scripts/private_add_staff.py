from django.contrib.auth import get_user_model
User = get_user_model()

emails = [
    'vicmettomararen@gmail.com',
    'notminealon2017@gmail.com',
    'aroncoolman627@gmail.com'
]


def add_roles(emails=None, is_staff=True, is_community_manager=True, is_superuser=False):
    users = User.objects.filter(
        email__in=emails
    ).update(
        is_staff=True,
        is_superuser=is_superuser,
        is_community_manager=True
    )

add_roles(emails=emails, is_superuser=True)


"""
ssh -i ~/.ssh/linode deploy@172.237.118.25
cd the_arena/
source venv/bin/activate
cd backend/
python manage.py shell
"""