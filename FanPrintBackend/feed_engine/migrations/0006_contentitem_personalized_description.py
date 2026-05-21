# Generated migration for adding personalized_description field to ContentItem

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('feed_engine', '0005_userprofile_favorite_teams_userprofile_rival_teams_and_more'),
    ]

    operations = [
        migrations.AddField(
            model_name='contentitem',
            name='personalized_description',
            field=models.TextField(blank=True, null=True),
        ),
    ]
