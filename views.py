
from django.shortcuts import render, redirect
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.decorators import login_required
from django.contrib import messages
from django.db import transaction
from django.utils import timezone
from django.db.models import Q

from .models import ParkingSlot, ParkingRecord


# LOGIN
def login_view(request):
    if request.user.is_authenticated:
        return redirect("dashboard")

    if request.method == "POST":
        username = request.POST.get("username")
        password = request.POST.get("password")

        user = authenticate(request, username=username, password=password)

        if user is not None:
            login(request, user)
            return redirect("dashboard")

        messages.error(request, "Invalid username or password")

    return render(request, "login.html")

    
# DASHBOARD
@login_required
def dashboard(request):
    total = ParkingSlot.objects.count()
    occupied = ParkingSlot.objects.filter(status='Occupied').count()
    free = ParkingSlot.objects.filter(status='Free').count()
    active_vehicles = ParkingRecord.objects.filter(is_active=True).count()

    recent_records = ParkingRecord.objects.all()[:8]

    return render(request, 'index.html', {
        'page': 'dashboard',
        'total': total,
        'occupied': occupied,
        'free': free,
        'active_vehicles': active_vehicles,
        'recent_records': recent_records,
    })


# PARKING MAP
@login_required
def slots_view(request):
    slots = ParkingSlot.objects.all().order_by('slot_type', 'slot_number')

    bike_slots = slots.filter(slot_type='Bike')
    car_slots = slots.filter(slot_type='Car')

    return render(request, 'index.html', {
        'page': 'slots',
        'bike_slots': bike_slots,
        'car_slots': car_slots,
        'total': slots.count(),
        'free': slots.filter(status='Free').count(),
        'occupied': slots.filter(status='Occupied').count(),
    })


# VEHICLE ENTRY
@login_required
def entry_view(request):
    if request.method == 'POST':
        vehicle_number = request.POST.get('vehicle_number', '').strip().upper()
        vehicle_type = request.POST.get('vehicle_type', '')

        if not vehicle_number or vehicle_type not in ['Bike', 'Car']:
            messages.error(request, 'Please enter a valid vehicle number and type.')
            return redirect('entry')

        with transaction.atomic():
            duplicate = ParkingRecord.objects.filter(
                vehicle_number__iexact=vehicle_number,
                is_active=True
            ).exists()

            if duplicate:
                messages.error(request, 'This vehicle is already parked.')
                return redirect('entry')

            slot = ParkingSlot.objects.select_for_update().filter(
                slot_type=vehicle_type,
                status='Free'
            ).order_by('slot_number').first()

            if not slot:
                messages.error(request, f'No available {vehicle_type} parking slots.')
                return redirect('entry')

            slot.status = 'Occupied'
            slot.save()

            record = ParkingRecord.objects.create(
                vehicle_number=vehicle_number,
                vehicle_type=vehicle_type,
                slot=slot,
                is_active=True
            )

        messages.success(
            request,
            f'{vehicle_number} parked successfully in {slot.slot_number}.'
        )
        return redirect('entry')

    active_records = ParkingRecord.objects.filter(is_active=True).order_by('-entry_time')

    return render(request, 'index.html', {
        'page': 'entry',
        'active_records': active_records,
        'bike_free': ParkingSlot.objects.filter(slot_type='Bike', status='Free').count(),
        'car_free': ParkingSlot.objects.filter(slot_type='Car', status='Free').count(),
    })


# VEHICLE EXIT
@login_required
def exit_view(request):
    if request.method == 'POST':
        vehicle_number = request.POST.get('vehicle_number', '').strip().upper()

        record = ParkingRecord.objects.filter(
            vehicle_number__iexact=vehicle_number,
            is_active=True
        ).first()

        if not record:
            messages.error(request, 'Active parking record not found.')
            return redirect('exit')

        now = timezone.now()
        duration_seconds = (now - record.entry_time).total_seconds()

        # Any started hour is charged as a full hour.
        duration_hours = max(1, int((duration_seconds + 3599) // 3600))

        # First hour Rs. 20, each additional hour Rs. 10.
        amount = min(20 + max(0, duration_hours - 1) * 10, 100)

        with transaction.atomic():
            record.exit_time = now
            record.duration_hours = duration_hours
            record.amount = amount
            record.is_active = False
            record.save()

            slot = record.slot
            slot.status = 'Free'
            slot.save()

        messages.success(
            request,
            f'{vehicle_number} checked out. Duration: {duration_hours} hour(s). Charge: ₹{amount}.'
        )
        return redirect('exit')

    active_records = ParkingRecord.objects.filter(is_active=True).order_by('-entry_time')

    return render(request, 'index.html', {
        'page': 'exit',
        'active_records': active_records,
    })


# VEHICLE RECORDS
@login_required
def records_view(request):
    records = ParkingRecord.objects.all().select_related('slot')

    search = request.GET.get('search', '').strip()
    if search:
        records = records.filter(
            Q(vehicle_number__icontains=search) |
            Q(slot__slot_number__icontains=search)
        )

    status = request.GET.get('status', '')
    if status == 'active':
        records = records.filter(is_active=True)
    elif status == 'completed':
        records = records.filter(is_active=False)

    return render(request, 'index.html', {
        'page': 'records',
        'records': records,
        'search': search,
        'status_filter': status,
    })


# LOGOUT
@login_required
def logout_view(request):
    logout(request)
    return redirect('login')
