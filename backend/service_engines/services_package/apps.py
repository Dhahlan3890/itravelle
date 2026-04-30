from django.apps import AppConfig


class ServicesPackageConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'service_engines.services_package'
    label = 'services_package'
    verbose_name = 'Service Engine — Package'
