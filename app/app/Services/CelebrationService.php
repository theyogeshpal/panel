<?php

namespace App\Services;

use App\Models\Employee;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Facades\Session;

class CelebrationService
{
    /**
     * Parse date string robustly handling varied formats (d-m-Y, Y-m-d, d/m/Y, etc.)
     *
     * @param mixed $dateStr
     * @return Carbon|null
     */
    public static function parseFlexibleDate($dateStr): ?Carbon
    {
        if (empty($dateStr)) {
            return null;
        }

        if ($dateStr instanceof Carbon) {
            return ($dateStr->year >= 1900 && $dateStr->year < 2100) ? $dateStr : null;
        }

        if ($dateStr instanceof \DateTimeInterface) {
            $c = Carbon::instance($dateStr);
            return ($c->year >= 1900 && $c->year < 2100) ? $c : null;
        }

        $str = trim((string) $dateStr);

        // Filter invalid / zero / negative placeholder dates
        if (
            $str === '' ||
            $str === '0000-00-00' ||
            $str === '0000-00-00 00:00:00' ||
            str_contains($str, '-0001') ||
            str_contains($str, '0000-') ||
            str_starts_with($str, '-')
        ) {
            return null;
        }

        // Common formats in database
        $formats = [
            'd-m-Y', 'Y-m-d', 'd/m/Y', 'Y/m/d', 'd.m.Y', 'm/d/Y',
            'd-m-Y H:i:s', 'Y-m-d H:i:s', 'd/m/Y H:i:s', 'Y/m/d H:i:s'
        ];

        foreach ($formats as $format) {
            try {
                $parsed = Carbon::createFromFormat($format, $str);
                if ($parsed !== false && $parsed->year >= 1900 && $parsed->year < 2100) {
                    return $parsed;
                }
            } catch (\Throwable $e) {
                // Continue to next format
            }
        }

        try {
            $parsed = Carbon::parse($str);
            if ($parsed && $parsed->year >= 1900 && $parsed->year < 2100) {
                return $parsed;
            }
        } catch (\Throwable $e) {
            return null;
        }

        return null;
    }

    /**
     * Check if a given date matches today's month and day
     *
     * @param Carbon|null $parsedDate
     * @param Carbon|null $today
     * @return bool
     */
    public static function isTodayEvent($parsedDate, ?Carbon $today = null): bool
    {
        if (!$parsedDate) {
            return false;
        }
        $today = $today ?: Carbon::today();
        return ($parsedDate->day === $today->day && $parsedDate->month === $today->month);
    }

    /**
     * Calculate next occurrence of an annual event (month & day) relative to $today.
     *
     * @param Carbon|null $parsedDate
     * @param Carbon|null $today
     * @return array|null
     */
    public static function getEventTiming(?Carbon $parsedDate, ?Carbon $today = null): ?array
    {
        if (!$parsedDate) {
            return null;
        }

        $today = ($today ?: Carbon::today())->copy()->startOfDay();
        $month = (int) $parsedDate->month;
        $day = (int) $parsedDate->day;
        $year = (int) $today->year;

        if ($month === 2 && $day === 29 && !Carbon::createFromDate($year, 1, 1)->isLeapYear()) {
            $nextDate = Carbon::createFromDate($year, 2, 28)->startOfDay();
        } else {
            $nextDate = Carbon::createFromDate($year, $month, $day)->startOfDay();
        }

        if ($nextDate->lt($today)) {
            $nextYear = $year + 1;
            if ($month === 2 && $day === 29 && !Carbon::createFromDate($nextYear, 1, 1)->isLeapYear()) {
                $nextDate = Carbon::createFromDate($nextYear, 2, 28)->startOfDay();
            } else {
                $nextDate = Carbon::createFromDate($nextYear, $month, $day)->startOfDay();
            }
        }

        $daysUntil = (int) $today->diffInDays($nextDate, false);
        $years = (int) ($nextDate->year - $parsedDate->year);

        return [
            'is_today' => ($daysUntil === 0),
            'days_until' => $daysUntil,
            'next_date' => $nextDate,
            'years' => $years,
        ];
    }

    /**
     * Get active celebration data for an employee
     *
     * @param Employee|User|null $employee
     * @param Carbon|null $today
     * @return array|null
     */
    public function getCelebrationForEmployee($employee = null, ?Carbon $today = null): ?array
    {
        if (!$employee) {
            return null;
        }

        // If a User instance was passed, resolve the Employee record
        if ($employee instanceof User) {
            $user = $employee;
            $employee = $user->employee ?: Employee::find($user->id);
            if (!$employee) {
                return null;
            }
        } else {
            $user = User::find($employee->id);
        }

        // Eager load relationships if not already loaded
        if (method_exists($employee, 'loadMissing')) {
            $employee->loadMissing(['department:id,department_name', 'designation:id,designation_name', 'namePrefix']);
        }

        $today = $today ?: Carbon::today();
        $events = [];

        // 1. Birthday Check (day and month match today)
        $dob = self::parseFlexibleDate($employee->date_of_birth);
        if (self::isTodayEvent($dob, $today)) {
            $age = $dob ? ($today->year - $dob->year) : null;
            $events[] = [
                'type' => 'birthday',
                'theme' => 'birthday',
                'header_badge' => '👑 UUHF HRMS CELEBRATION',
                'status_badge' => '🎂 Birthday Celebration',
                'badge' => '🎂 Birthday Celebration',
                'title' => 'Happy Birthday!',
                'subtitle' => 'WISHING YOU A VERY',
                'heading' => 'Wishing You a Very Happy Birthday!',
                'headline' => 'Wishing You a Very Happy Birthday!',
                'quote' => 'May your special day be filled with joy, wonderful memories, and good health. The UUHF HRMS family wishes you grand success, prosperity, and joyous celebrations ahead!',
                'message' => 'May your special day be filled with joy, wonderful memories, and good health. The UUHF HRMS family wishes you grand success, prosperity, and joyous celebrations ahead!',
                'primary_button_text' => '🎉 Blast More Confetti!',
                'primary_button_icon' => '🎉',
                'audio_file' => 'audio/happy_birthday.wav',
                'audio_path' => asset('audio/happy_birthday.wav'),
                'years' => $age,
                'detail' => $age ? "Celebrating your special day ({$age}th Birthday)" : "Celebrating your special day",
                'theme_config' => [
                    'primary_color' => '#7C3AED',
                    'accent_color' => '#A855F7',
                    'gradient_from' => '#7C3AED',
                    'gradient_to' => '#4F46E5',
                    'glow_color' => 'rgba(124, 58, 237, 0.55)',
                    'border_color' => 'rgba(168, 85, 247, 0.6)',
                    'particles' => 'balloons_confetti',
                ],
            ];
        }

        // 2. Marriage Anniversary Check (day and month match today)
        $marrDate = self::parseFlexibleDate($employee->marriege_registration_date);
        if (self::isTodayEvent($marrDate, $today)) {
            $yearsMarried = $marrDate ? ($today->year - $marrDate->year) : 0;
            $events[] = [
                'type' => 'wedding_anniversary',
                'theme' => 'anniversary',
                'header_badge' => '💍 UUHF HRMS WEDDING ANNIVERSARY',
                'status_badge' => '💍 Wedding Anniversary',
                'badge' => '💍 Wedding Anniversary',
                'title' => 'Happy Wedding Anniversary!',
                'subtitle' => 'WISHING YOU BOTH A LIFETIME OF LOVE',
                'heading' => 'Happy Marriage Anniversary!',
                'headline' => 'Happy Marriage Anniversary!',
                'quote' => 'Wishing you and your life partner a wonderful anniversary filled with love, companionship, mutual respect, and infinite happiness. Congratulations on this beautiful milestone!',
                'message' => 'Wishing you and your life partner a wonderful anniversary filled with love, companionship, mutual respect, and infinite happiness. Congratulations on this beautiful milestone!',
                'primary_button_text' => '🌹 Shower Flower Petals!',
                'primary_button_icon' => '🌹',
                'audio_file' => 'audio/anniversary.wav',
                'audio_path' => asset('audio/anniversary.wav'),
                'years' => $yearsMarried,
                'detail' => $yearsMarried > 0 ? "Celebrating {$yearsMarried} blissful year" . ($yearsMarried > 1 ? "s" : "") . " of togetherness" : "Wishing you eternal togetherness",
                'theme_config' => [
                    'primary_color' => '#f43f5e',
                    'accent_color' => '#fbbf24',
                    'gradient_from' => '#f43f5e',
                    'gradient_to' => '#e11d48',
                    'glow_color' => 'rgba(244, 63, 94, 0.4)',
                    'border_color' => 'rgba(244, 63, 94, 0.5)',
                    'particles' => 'petals_hearts',
                ],
            ];
        }

        // 3. Work Anniversary Check (day and month match joining_date AND completed years >= 1)
        $joiningDateStr = $employee->joining_date ?: ($employee->joining_date_letter ?: $employee->appointment_date);
        $joiningDate = self::parseFlexibleDate($joiningDateStr);
        if (self::isTodayEvent($joiningDate, $today)) {
            $yearsCompleted = $joiningDate ? ($today->year - $joiningDate->year) : 0;
            if ($yearsCompleted >= 1) {
                $ordinal = self::ordinal($yearsCompleted);
                $events[] = [
                    'type' => 'work_anniversary',
                    'theme' => 'anniversary',
                    'header_badge' => '⭐ UUHF HRMS WORK MILESTONE',
                    'status_badge' => '⭐ Work Milestone',
                    'badge' => '⭐ Work Milestone',
                    'title' => 'Happy Work Anniversary!',
                    'subtitle' => 'CELEBRATING YOUR DEDICATION & EXCELLENCE',
                    'heading' => "Celebrating Your {$ordinal} Work Anniversary!",
                    'headline' => "Celebrating Your {$ordinal} Work Anniversary!",
                    'quote' => "Congratulations on completing {$yearsCompleted} successful year" . ($yearsCompleted > 1 ? "s" : "") . " of dedicated service with UUHF HRMS! Thank you for your commitment, loyalty, and exceptional contribution to the institution.",
                    'message' => "Congratulations on completing {$yearsCompleted} successful year" . ($yearsCompleted > 1 ? "s" : "") . " of dedicated service with UUHF HRMS! Thank you for your commitment, loyalty, and exceptional contribution to the institution.",
                    'primary_button_text' => '🌹 Shower Flower Petals!',
                    'primary_button_icon' => '🌹',
                    'audio_file' => 'audio/anniversary.wav',
                    'audio_path' => asset('audio/anniversary.wav'),
                    'years' => $yearsCompleted,
                    'detail' => "{$yearsCompleted} Year" . ($yearsCompleted > 1 ? "s" : "") . " of Excellence & Service",
                    'theme_config' => [
                        'primary_color' => '#f59e0b',
                        'accent_color' => '#fbbf24',
                        'gradient_from' => '#f59e0b',
                        'gradient_to' => '#d97706',
                        'glow_color' => 'rgba(245, 158, 11, 0.4)',
                        'border_color' => 'rgba(245, 158, 11, 0.5)',
                        'particles' => 'petals_hearts',
                    ],
                ];
            }
        }

        if (empty($events)) {
            return null;
        }

        // Primary active event (Birthday takes precedence if multiple occur on the same day)
        $primaryEvent = $events[0];

        // Format employee name
        $prefix = $employee->namePrefix->prefix_name ?? ($employee->prefix->prefix_name ?? '');
        $firstName = ucfirst(trim($employee->first_name ?? ''));
        $lastName = ucfirst(trim($employee->last_name ?? ''));
        $employeeName = trim($prefix . ' ' . $firstName . ' ' . $lastName);
        if (empty($employeeName)) {
            $employeeName = $employee->full_name ?? ($user->username ?? 'Colleague');
        }

        // Designation & Department
        $designationName = !empty($employee->designation->designation_name)
            ? html_entity_decode($employee->designation->designation_name)
            : '';
        $departmentName = !empty($employee->department->department_name)
            ? html_entity_decode($employee->department->department_name)
            : '';

        // Avatar URL
        $avatarUrl = asset('uploads/profile_photos/happy_birthday.jpeg');
        if ($user && !empty($user->profile_photo)) {
            $photoPath = public_path('uploads/profile_photos/' . $user->profile_photo);
            if (file_exists($photoPath)) {
                $avatarUrl = asset('uploads/profile_photos/' . $user->profile_photo);
            }
        }

        $sessionKey = 'uuhf_celeb_' . $today->format('Y-m-d') . '_' . $primaryEvent['type'] . '_' . $employee->id;

        return [
            'has_celebration' => true,
            'shouldShow' => !Session::has($sessionKey),
            'sessionKey' => $sessionKey,
            'type' => $primaryEvent['type'],
            'theme' => $primaryEvent['theme'],
            'header_badge' => $primaryEvent['header_badge'],
            'status_badge' => $primaryEvent['status_badge'],
            'badge' => $primaryEvent['badge'],
            'title' => $primaryEvent['title'],
            'subtitle' => $primaryEvent['subtitle'],
            'heading' => $primaryEvent['heading'],
            'headline' => $primaryEvent['headline'],
            'quote' => $primaryEvent['quote'],
            'message' => $primaryEvent['message'],
            'primary_button_text' => $primaryEvent['primary_button_text'],
            'primary_button_icon' => $primaryEvent['primary_button_icon'],
            'audio_file' => $primaryEvent['audio_file'],
            'audio_path' => $primaryEvent['audio_path'],
            'years' => $primaryEvent['years'],
            'theme_config' => $primaryEvent['theme_config'],
            'events' => $events,
            'primary_event' => $primaryEvent,
            'employee' => $employee,
            'employeeName' => $employeeName,
            'user' => $user,
            'designation_name' => $designationName,
            'department_name' => $departmentName,
            'avatar_url' => $avatarUrl,
            'formatted_date' => $today->format('d M'),
            'event_date_key' => $today->format('Y-m-d'),
            'today' => $today->toDateString(),
        ];
    }

    /**
     * Static helper for backward compatibility and direct blade calls
     *
     * @param mixed $user
     * @param bool $checkSession
     * @return array|null
     */
    public static function getCelebrationData($user, $checkSession = true): ?array
    {
        if (!$user) {
            return null;
        }

        $service = new self();
        $employee = ($user instanceof Employee) ? $user : ($user->employee ?: Employee::find($user->id));
        return $service->getCelebrationForEmployee($employee);
    }

    /**
     * Get all active celebrations across the organization (or college) for today.
     *
     * @param Carbon|null $today
     * @param mixed $collegeId
     * @return array
     */
    public function getOrganizationCelebrationsToday(?Carbon $today = null, $collegeId = null): array
    {
        $today = $today ?: Carbon::today();
        $query = Employee::where('is_active', 1)
            ->with([
                'department:id,department_name',
                'designation:id,designation_name',
                'namePrefix',
                'user:id,username,email,contact_no,profile_photo'
            ]);

        if (!empty($collegeId)) {
            if (is_array($collegeId)) {
                $query->whereIn('college_id', $collegeId);
            } elseif (is_string($collegeId) && str_contains($collegeId, ',')) {
                $query->whereIn('college_id', explode(',', $collegeId));
            } else {
                $query->where('college_id', $collegeId);
            }
        }

        $employees = $query->get();

        $all = [];
        $upcomingCandidates = [];
        $birthdays = [];
        $weddingAnniversaries = [];
        $workAnniversaries = [];

        foreach ($employees as $employee) {
            $prefix = $employee->namePrefix->prefix_name ?? ($employee->prefix->prefix_name ?? '');
            $firstName = ucfirst(trim($employee->first_name ?? ''));
            $lastName = ucfirst(trim($employee->last_name ?? ''));
            $name = trim($prefix . ' ' . $firstName . ' ' . $lastName);
            if (empty($name)) {
                $name = $employee->full_name ?? ($employee->user->username ?? 'Colleague');
            }

            // Avatar resolution
            $avatarUrl = asset('uploads/profile_photos/happy_birthday.jpeg');
            if (!empty($employee->user->profile_photo)) {
                $photoPath = public_path('uploads/profile_photos/' . $employee->user->profile_photo);
                if (file_exists($photoPath)) {
                    $avatarUrl = asset('uploads/profile_photos/' . $employee->user->profile_photo);
                }
            }

            $deptName = !empty($employee->department->department_name)
                ? html_entity_decode($employee->department->department_name)
                : 'Department';
            $desigName = !empty($employee->designation->designation_name)
                ? html_entity_decode($employee->designation->designation_name)
                : 'Staff';

            $email = $employee->email ?? ($employee->user->email ?? null);
            $phone = $employee->contact_no ?? ($employee->user->contact_no ?? null);

            // 1. Birthday Check (Today & Upcoming)
            $dob = self::parseFlexibleDate($employee->date_of_birth);
            $dobTiming = self::getEventTiming($dob, $today);
            if ($dobTiming) {
                $age = $dobTiming['years'] > 0 ? $dobTiming['years'] : null;
                $ordinalAge = $age ? self::ordinal($age) : null;
                $isToday = $dobTiming['is_today'];
                $daysUntil = $dobTiming['days_until'];
                $nextDate = $dobTiming['next_date'];
                $dateShort = $nextDate->format('d M');

                $item = [
                    'employee_id' => $employee->id,
                    'name' => $name,
                    'email' => $email,
                    'phone' => $phone,
                    'avatar_url' => $avatarUrl,
                    'department_id' => $employee->department_id,
                    'department_name' => $deptName,
                    'designation_name' => $desigName,
                    'type' => 'birthday',
                    'is_today' => $isToday,
                    'time_category' => $isToday ? 'today' : 'upcoming',
                    'days_until' => $daysUntil,
                    'event_date_formatted' => $nextDate->format('d M Y'),
                    'event_date_short' => $dateShort,
                    'when_label' => $isToday ? 'Today' : ($daysUntil === 1 ? "Tomorrow • {$dateShort}" : "In {$daysUntil} days • {$dateShort}"),
                    'badge' => '🎂 Birthday',
                    'badge_icon' => '🎂',
                    'badge_color' => 'linear-gradient(135deg, #7C3AED, #A855F7)',
                    'badge_bg' => '#F3E8FF',
                    'badge_text' => '#7C3AED',
                    'badge_border' => '#DDD6FE',
                    'years' => $age,
                    'title' => 'Birthday Celebration',
                    'wishing_text' => $isToday
                        ? ($ordinalAge ? "Celebrating {$ordinalAge} Birthday today!" : "Celebrating Birthday today!")
                        : ($ordinalAge ? "Upcoming {$ordinalAge} Birthday on {$dateShort}!" : "Upcoming Birthday on {$dateShort}!"),
                    'short_quote' => 'Wishing you joy, good health, and success!',
                ];

                if ($isToday) {
                    $birthdays[] = $item;
                    $all[] = $item;
                } else {
                    $upcomingCandidates[] = $item;
                }
            }

            // 2. Wedding Anniversary Check (Today & Upcoming)
            $marr = self::parseFlexibleDate($employee->marriege_registration_date);
            $marrTiming = self::getEventTiming($marr, $today);
            if ($marrTiming) {
                $years = $marrTiming['years'];
                $isToday = $marrTiming['is_today'];
                $daysUntil = $marrTiming['days_until'];
                $nextDate = $marrTiming['next_date'];
                $dateShort = $nextDate->format('d M');

                if ($years >= 0) {
                    $item = [
                        'employee_id' => $employee->id,
                        'name' => $name,
                        'email' => $email,
                        'phone' => $phone,
                        'avatar_url' => $avatarUrl,
                        'department_id' => $employee->department_id,
                        'department_name' => $deptName,
                        'designation_name' => $desigName,
                        'type' => 'wedding_anniversary',
                        'is_today' => $isToday,
                        'time_category' => $isToday ? 'today' : 'upcoming',
                        'days_until' => $daysUntil,
                        'event_date_formatted' => $nextDate->format('d M Y'),
                        'event_date_short' => $dateShort,
                        'when_label' => $isToday ? 'Today' : ($daysUntil === 1 ? "Tomorrow • {$dateShort}" : "In {$daysUntil} days • {$dateShort}"),
                        'badge' => '💍 Wedding Anniversary',
                        'badge_icon' => '💍',
                        'badge_color' => 'linear-gradient(135deg, #E11D48, #F43F5E)',
                        'badge_bg' => '#FFE4E6',
                        'badge_text' => '#E11D48',
                        'badge_border' => '#FECDD3',
                        'years' => $years,
                        'title' => 'Wedding Anniversary',
                        'wishing_text' => $isToday
                            ? ($years > 0 ? "Celebrating {$years} years of togetherness!" : "Happy Wedding Anniversary!")
                            : ($years > 0 ? "Upcoming " . self::ordinal($years) . " Wedding Anniversary on {$dateShort}!" : "Upcoming Wedding Anniversary on {$dateShort}!"),
                        'short_quote' => 'Wishing you both a lifetime of love and happiness!',
                    ];

                    if ($isToday) {
                        $weddingAnniversaries[] = $item;
                        $all[] = $item;
                    } else {
                        $upcomingCandidates[] = $item;
                    }
                }
            }

            // 3. Work Anniversary Check (Today & Upcoming)
            $joiningDateStr = $employee->joining_date ?: ($employee->joining_date_letter ?: $employee->appointment_date);
            $join = self::parseFlexibleDate($joiningDateStr);
            $joinTiming = self::getEventTiming($join, $today);
            if ($joinTiming) {
                $years = $joinTiming['years'];
                $isToday = $joinTiming['is_today'];
                $daysUntil = $joinTiming['days_until'];
                $nextDate = $joinTiming['next_date'];
                $dateShort = $nextDate->format('d M');

                if ($years >= 1) {
                    $ordinal = self::ordinal($years);
                    $item = [
                        'employee_id' => $employee->id,
                        'name' => $name,
                        'email' => $email,
                        'phone' => $phone,
                        'avatar_url' => $avatarUrl,
                        'department_id' => $employee->department_id,
                        'department_name' => $deptName,
                        'designation_name' => $desigName,
                        'type' => 'work_anniversary',
                        'is_today' => $isToday,
                        'time_category' => $isToday ? 'today' : 'upcoming',
                        'days_until' => $daysUntil,
                        'event_date_formatted' => $nextDate->format('d M Y'),
                        'event_date_short' => $dateShort,
                        'when_label' => $isToday ? 'Today' : ($daysUntil === 1 ? "Tomorrow • {$dateShort}" : "In {$daysUntil} days • {$dateShort}"),
                        'badge' => "⭐ {$ordinal} Work Anniversary",
                        'badge_icon' => '⭐',
                        'badge_color' => 'linear-gradient(135deg, #D97706, #F59E0B)',
                        'badge_bg' => '#FEF3C7',
                        'badge_text' => '#D97706',
                        'badge_border' => '#FDE68A',
                        'years' => $years,
                        'title' => 'Work Anniversary',
                        'wishing_text' => $isToday
                            ? "Celebrating {$years} dedicated years with UUHF HRMS!"
                            : "Upcoming {$ordinal} Work Anniversary on {$dateShort}!",
                        'short_quote' => 'Thank you for your valuable dedication and commitment!',
                    ];

                    if ($isToday) {
                        $workAnniversaries[] = $item;
                        $all[] = $item;
                    } else {
                        $upcomingCandidates[] = $item;
                    }
                }
            }
        }

        // Sort upcoming candidates by closest date first
        usort($upcomingCandidates, function ($a, $b) {
            return ($a['days_until'] <=> $b['days_until']);
        });

        // Take only top 3 closest upcoming celebrations
        $upcoming = array_slice($upcomingCandidates, 0, 3);

        $combinedAll = array_merge($all, $upcoming);

        return [
            'all' => $all,
            'today_items' => $all,
            'upcoming_items' => $upcoming,
            'combined_all' => $combinedAll,
            'birthdays' => $birthdays,
            'wedding_anniversaries' => $weddingAnniversaries,
            'work_anniversaries' => $workAnniversaries,
            'total_count' => count($all),
            'today_count' => count($all),
            'upcoming_count' => count($upcoming),
            'combined_count' => count($combinedAll),
            'birthdays_count' => count($birthdays),
            'wedding_count' => count($weddingAnniversaries),
            'work_count' => count($workAnniversaries),
            'date_formatted' => $today->format('d M Y'),
        ];
    }

    /**
     * Get celebrations today for a specific department.
     *
     * @param mixed $departmentId
     * @param Carbon|null $today
     * @param mixed $currentEmployeeId
     * @return array
     */
    public function getDepartmentCelebrationsToday($departmentId, ?Carbon $today = null, $currentEmployeeId = null): array
    {
        if (empty($departmentId)) {
            return [
                'all' => [],
                'birthdays' => [],
                'wedding_anniversaries' => [],
                'work_anniversaries' => [],
                'total_count' => 0,
                'birthdays_count' => 0,
                'wedding_count' => 0,
                'work_count' => 0,
                'department_name' => '',
                'date_formatted' => ($today ?: Carbon::today())->format('d M Y'),
            ];
        }

        $today = $today ?: Carbon::today();
        $query = Employee::where('is_active', 1)
            ->where('department_id', $departmentId)
            ->with([
                'department:id,department_name',
                'designation:id,designation_name',
                'namePrefix',
                'user:id,username,email,contact_no,profile_photo'
            ]);

        $employees = $query->get();

        $all = [];
        $upcomingCandidates = [];
        $birthdays = [];
        $weddingAnniversaries = [];
        $workAnniversaries = [];
        $departmentName = '';

        foreach ($employees as $employee) {
            if (empty($departmentName) && !empty($employee->department->department_name)) {
                $departmentName = html_entity_decode($employee->department->department_name);
            }

            $prefix = $employee->namePrefix->prefix_name ?? ($employee->prefix->prefix_name ?? '');
            $firstName = ucfirst(trim($employee->first_name ?? ''));
            $lastName = ucfirst(trim($employee->last_name ?? ''));
            $name = trim($prefix . ' ' . $firstName . ' ' . $lastName);
            if (empty($name)) {
                $name = $employee->full_name ?? ($employee->user->username ?? 'Colleague');
            }

            // Avatar resolution
            $avatarUrl = asset('uploads/profile_photos/happy_birthday.jpeg');
            if (!empty($employee->user->profile_photo)) {
                $photoPath = public_path('uploads/profile_photos/' . $employee->user->profile_photo);
                if (file_exists($photoPath)) {
                    $avatarUrl = asset('uploads/profile_photos/' . $employee->user->profile_photo);
                }
            }

            $deptName = !empty($employee->department->department_name)
                ? html_entity_decode($employee->department->department_name)
                : 'Department';
            $desigName = !empty($employee->designation->designation_name)
                ? html_entity_decode($employee->designation->designation_name)
                : 'Staff';

            $email = $employee->email ?? ($employee->user->email ?? null);
            $phone = $employee->contact_no ?? ($employee->user->contact_no ?? null);
            $isSelf = ($currentEmployeeId && (int)$employee->id === (int)$currentEmployeeId);

            // 1. Birthday Check (Today & Upcoming)
            $dob = self::parseFlexibleDate($employee->date_of_birth);
            $dobTiming = self::getEventTiming($dob, $today);
            if ($dobTiming) {
                $age = $dobTiming['years'] > 0 ? $dobTiming['years'] : null;
                $ordinalAge = $age ? self::ordinal($age) : null;
                $isToday = $dobTiming['is_today'];
                $daysUntil = $dobTiming['days_until'];
                $nextDate = $dobTiming['next_date'];
                $dateShort = $nextDate->format('d M');

                $item = [
                    'employee_id' => $employee->id,
                    'name' => $name,
                    'is_self' => $isSelf,
                    'email' => $email,
                    'phone' => $phone,
                    'avatar_url' => $avatarUrl,
                    'department_id' => $employee->department_id,
                    'department_name' => $deptName,
                    'designation_name' => $desigName,
                    'type' => 'birthday',
                    'is_today' => $isToday,
                    'time_category' => $isToday ? 'today' : 'upcoming',
                    'days_until' => $daysUntil,
                    'event_date_formatted' => $nextDate->format('d M Y'),
                    'event_date_short' => $dateShort,
                    'when_label' => $isToday ? 'Today' : ($daysUntil === 1 ? "Tomorrow • {$dateShort}" : "In {$daysUntil} days • {$dateShort}"),
                    'badge' => '🎂 Birthday',
                    'badge_icon' => '🎂',
                    'badge_color' => 'linear-gradient(135deg, #7C3AED, #A855F7)',
                    'badge_bg' => '#F3E8FF',
                    'badge_text' => '#7C3AED',
                    'badge_border' => '#DDD6FE',
                    'years' => $age,
                    'title' => 'Birthday Celebration',
                    'wishing_text' => $isToday
                        ? ($ordinalAge ? "Celebrating {$ordinalAge} Birthday today!" : "Celebrating Birthday today!")
                        : ($ordinalAge ? "Upcoming {$ordinalAge} Birthday on {$dateShort}!" : "Upcoming Birthday on {$dateShort}!"),
                    'short_quote' => 'Wishing joy, good health, and wonderful memories!',
                ];
                if ($isToday) {
                    $birthdays[] = $item;
                    $all[] = $item;
                } else {
                    $upcomingCandidates[] = $item;
                }
            }

            // 2. Wedding Anniversary Check (Today & Upcoming)
            $marr = self::parseFlexibleDate($employee->marriege_registration_date);
            $marrTiming = self::getEventTiming($marr, $today);
            if ($marrTiming) {
                $years = $marrTiming['years'];
                $isToday = $marrTiming['is_today'];
                $daysUntil = $marrTiming['days_until'];
                $nextDate = $marrTiming['next_date'];
                $dateShort = $nextDate->format('d M');

                if ($years >= 0) {
                    $item = [
                        'employee_id' => $employee->id,
                        'name' => $name,
                        'is_self' => $isSelf,
                        'email' => $email,
                        'phone' => $phone,
                        'avatar_url' => $avatarUrl,
                        'department_id' => $employee->department_id,
                        'department_name' => $deptName,
                        'designation_name' => $desigName,
                        'type' => 'wedding_anniversary',
                        'is_today' => $isToday,
                        'time_category' => $isToday ? 'today' : 'upcoming',
                        'days_until' => $daysUntil,
                        'event_date_formatted' => $nextDate->format('d M Y'),
                        'event_date_short' => $dateShort,
                        'when_label' => $isToday ? 'Today' : ($daysUntil === 1 ? "Tomorrow • {$dateShort}" : "In {$daysUntil} days • {$dateShort}"),
                        'badge' => '💍 Wedding Anniversary',
                        'badge_icon' => '💍',
                        'badge_color' => 'linear-gradient(135deg, #E11D48, #F43F5E)',
                        'badge_bg' => '#FFE4E6',
                        'badge_text' => '#E11D48',
                        'badge_border' => '#FECDD3',
                        'years' => $years,
                        'title' => 'Wedding Anniversary',
                        'wishing_text' => $isToday
                            ? ($years > 0 ? "Celebrating {$years} years of togetherness!" : "Happy Wedding Anniversary!")
                            : ($years > 0 ? "Upcoming " . self::ordinal($years) . " Wedding Anniversary on {$dateShort}!" : "Upcoming Wedding Anniversary on {$dateShort}!"),
                        'short_quote' => 'Wishing you both eternal love, harmony, and togetherness!',
                    ];
                    if ($isToday) {
                        $weddingAnniversaries[] = $item;
                        $all[] = $item;
                    } else {
                        $upcomingCandidates[] = $item;
                    }
                }
            }

            // 3. Work Anniversary Check (Today & Upcoming)
            $joiningDateStr = $employee->joining_date ?: ($employee->joining_date_letter ?: $employee->appointment_date);
            $join = self::parseFlexibleDate($joiningDateStr);
            $joinTiming = self::getEventTiming($join, $today);
            if ($joinTiming) {
                $years = $joinTiming['years'];
                $isToday = $joinTiming['is_today'];
                $daysUntil = $joinTiming['days_until'];
                $nextDate = $joinTiming['next_date'];
                $dateShort = $nextDate->format('d M');

                if ($years >= 1) {
                    $ordinal = self::ordinal($years);
                    $item = [
                        'employee_id' => $employee->id,
                        'name' => $name,
                        'is_self' => $isSelf,
                        'email' => $email,
                        'phone' => $phone,
                        'avatar_url' => $avatarUrl,
                        'department_id' => $employee->department_id,
                        'department_name' => $deptName,
                        'designation_name' => $desigName,
                        'type' => 'work_anniversary',
                        'is_today' => $isToday,
                        'time_category' => $isToday ? 'today' : 'upcoming',
                        'days_until' => $daysUntil,
                        'event_date_formatted' => $nextDate->format('d M Y'),
                        'event_date_short' => $dateShort,
                        'when_label' => $isToday ? 'Today' : ($daysUntil === 1 ? "Tomorrow • {$dateShort}" : "In {$daysUntil} days • {$dateShort}"),
                        'badge' => "⭐ {$ordinal} Work Anniversary",
                        'badge_icon' => '⭐',
                        'badge_color' => 'linear-gradient(135deg, #D97706, #F59E0B)',
                        'badge_bg' => '#FEF3C7',
                        'badge_text' => '#D97706',
                        'badge_border' => '#FDE68A',
                        'years' => $years,
                        'title' => 'Work Anniversary',
                        'wishing_text' => $isToday
                            ? "Celebrating {$years} dedicated years with UUHF HRMS!"
                            : "Upcoming {$ordinal} Work Anniversary on {$dateShort}!",
                        'short_quote' => 'Thank you for your valuable dedication and commitment!',
                    ];
                    if ($isToday) {
                        $workAnniversaries[] = $item;
                        $all[] = $item;
                    } else {
                        $upcomingCandidates[] = $item;
                    }
                }
            }
        }

        usort($upcomingCandidates, function ($a, $b) {
            return ($a['days_until'] <=> $b['days_until']);
        });

        $upcoming = array_slice($upcomingCandidates, 0, 3);

        $combinedAll = array_merge($all, $upcoming);

        return [
            'all' => $all,
            'today_items' => $all,
            'upcoming_items' => $upcoming,
            'combined_all' => $combinedAll,
            'birthdays' => $birthdays,
            'wedding_anniversaries' => $weddingAnniversaries,
            'work_anniversaries' => $workAnniversaries,
            'total_count' => count($all),
            'today_count' => count($all),
            'upcoming_count' => count($upcoming),
            'combined_count' => count($combinedAll),
            'birthdays_count' => count($birthdays),
            'wedding_count' => count($weddingAnniversaries),
            'work_count' => count($workAnniversaries),
            'department_name' => $departmentName,
            'date_formatted' => $today->format('d M Y'),
        ];
    }

    /**
     * Static helper for organization celebrations today
     *
     * @param mixed $collegeId
     * @param Carbon|null $today
     * @return array
     */
    public static function getTodayCelebrations($collegeId = null, ?Carbon $today = null): array
    {
        $service = new self();
        return $service->getOrganizationCelebrationsToday($today, $collegeId);
    }

    /**
     * Static helper for department celebrations today
     *
     * @param mixed $departmentId
     * @param mixed $currentEmployeeId
     * @param Carbon|null $today
     * @return array
     */
    public static function getDepartmentCelebrations($departmentId, $currentEmployeeId = null, ?Carbon $today = null): array
    {
        $service = new self();
        return $service->getDepartmentCelebrationsToday($departmentId, $today, $currentEmployeeId);
    }

    /**
     * Mark celebration as shown in the server session
     *
     * @param string|null $sessionKey
     * @return void
     */
    public static function markCelebrationShown($sessionKey = null): void
    {
        $todayStr = Carbon::today()->toDateString();
        Session::put('celebration_popup_shown_' . $todayStr, true);
        Session::put('birthday_popup_shown', true);
        if ($sessionKey) {
            Session::put($sessionKey, true);
        }
    }

    /**
     * Format ordinal numbers (1st, 2nd, 3rd, 4th, etc.)
     *
     * @param int $number
     * @return string
     */
    public static function ordinal(int $number): string
     {
        $ends = ['th', 'st', 'nd', 'rd', 'th', 'th', 'th', 'th', 'th', 'th'];
        if ((($number % 100) >= 11) && (($number % 100) <= 13)) {
            return $number . 'th';
        }
        return $number . $ends[$number % 10];
    }
}
