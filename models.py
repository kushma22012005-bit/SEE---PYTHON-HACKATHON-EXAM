
from django.db import models
from django.contrib.auth.models import User


class ParkingSlot(models.Model):
    SLOT_TYPES = [
        ('Bike', 'Bike'),
        ('Car', 'Car'),
    ]

    STATUS_CHOICES = [
        ('Free', 'Free'),
        ('Occupied', 'Occupied'),
        ('Unavailable', 'Unavailable'),
    ]

    slot_number = models.CharField(max_length=10, unique=True)
    slot_type = models.CharField(max_length=10, choices=SLOT_TYPES)
    status = models.CharField(max_length=15, choices=STATUS_CHOICES, default='Free')

    def __str__(self):
        return f"{self.slot_number} - {self.slot_type} - {self.status}"


class ParkingRecord(models.Model):
    vehicle_number = models.CharField(max_length=20)
    vehicle_type = models.CharField(max_length=10, choices=[
        ('Bike', 'Bike'),
        ('Car', 'Car'),
    ])
    slot = models.ForeignKey(
        ParkingSlot,
        on_delete=models.PROTECT,
        related_name='records'
    )
    entry_time = models.DateTimeField(auto_now_add=True)
    exit_time = models.DateTimeField(null=True, blank=True)
    duration_hours = models.PositiveIntegerField(default=0)
    amount = models.DecimalField(max_digits=8, decimal_places=2, default=0)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.vehicle_number} - {self.slot.slot_number}"

    class Meta:
        ordering = ['-entry_time']
