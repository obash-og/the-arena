"""
Pytest configuration for The Arena backend tests.

Configures Celery to run in eager mode during tests so that
tasks execute synchronously and can be tested properly.
"""

import pytest
from django.conf import settings


@pytest.fixture(scope='session', autouse=True)
def configure_celery_for_tests():
    """
    Configure Celery to run in eager mode for tests.

    In eager mode, tasks execute synchronously in the same process,
    which allows tests to verify task behavior without needing
    a running Celery worker.
    """
    # Store original settings
    original_always_eager = getattr(
        settings, 'CELERY_TASK_ALWAYS_EAGER', False)
    original_eager_propagates = getattr(
        settings, 'CELERY_TASK_EAGER_PROPAGATES', False)

    # Enable eager mode
    settings.CELERY_TASK_ALWAYS_EAGER = True
    settings.CELERY_TASK_EAGER_PROPAGATES = True

    yield

    # Restore original settings
    settings.CELERY_TASK_ALWAYS_EAGER = original_always_eager
    settings.CELERY_TASK_EAGER_PROPAGATES = original_eager_propagates
