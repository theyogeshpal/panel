<?php

namespace App\Service;

// Load QRcode and DNS2D classes from internal app Service or vendor (guaranteed to exist on live server)
if (!class_exists('Milon\Barcode\QRcode')) {
    $qrCandidates = [
        app_path('Service/Barcode/QRcode.php'),
        __DIR__ . '/Barcode/QRcode.php',
        base_path('app/Service/Barcode/QRcode.php'),
        base_path('vendor/milon/barcode/src/Milon/Barcode/QRcode.php'),
        base_path('vendor/milon/milon/barcode/src/Milon/Barcode/QRcode.php'),
    ];
    foreach ($qrCandidates as $cand) {
        if (file_exists($cand)) {
            require_once $cand;
            break;
        }
    }
}

if (!class_exists('Milon\Barcode\DNS2D')) {
    $dns2dCandidates = [
        app_path('Service/Barcode/DNS2D.php'),
        __DIR__ . '/Barcode/DNS2D.php',
        base_path('app/Service/Barcode/DNS2D.php'),
        base_path('vendor/milon/barcode/src/Milon/Barcode/DNS2D.php'),
        base_path('vendor/milon/milon/barcode/src/Milon/Barcode/DNS2D.php'),
    ];
    foreach ($dns2dCandidates as $cand) {
        if (file_exists($cand)) {
            require_once $cand;
            break;
        }
    }
}

use Milon\Barcode\DNS2D;
use App\Models\Employee;

class EmployeeCardQrService
{
    /**
     * Resolve the best available College or University logo file path.
     *
     * @param Employee|array|string|null $data
     * @return string|null Absolute file path to logo
     */
    public static function resolveCollegeLogoPath($data = null): ?string
    {
        // 1. Explicit file path passed directly
        if (is_string($data) && !empty($data) && file_exists($data)) {
            return $data;
        }

        // 2. Employee instance specific logo
        if ($data instanceof Employee) {
            if (!empty($data->idCardSettings->logo_path)) {
                $p = public_path('uploads/' . $data->idCardSettings->logo_path);
                if (file_exists($p)) {
                    return $p;
                }
            }

            try {
                $globalSetting = \App\Models\EmployeeIdCardSetting::whereNotNull('logo_path')->latest('updated_at')->first();
                if ($globalSetting && !empty($globalSetting->logo_path)) {
                    $p = public_path('uploads/' . $globalSetting->logo_path);
                    if (file_exists($p)) {
                        return $p;
                    }
                }
            } catch (\Throwable $t) {
                // Ignore DB error and fallback
            }
        }

        // 3. Array payload (e.g. Student ID Card payload)
        if (is_array($data)) {
            if (!empty($data['college_logo_path']) && file_exists($data['college_logo_path'])) {
                return $data['college_logo_path'];
            }
            if (!empty($data['logo_path']) && file_exists(public_path('uploads/' . $data['logo_path']))) {
                return public_path('uploads/' . $data['logo_path']);
            }
            if (!empty($data['university_logo_url'])) {
                $parsedPath = parse_url($data['university_logo_url'], PHP_URL_PATH);
                if ($parsedPath) {
                    $relative = ltrim($parsedPath, '/');
                    if (file_exists(public_path($relative))) {
                        return public_path($relative);
                    }
                }
            }
        }

        // 4. Default College / University Seal candidates in order of quality
        $candidates = [
            public_path('uploads/logo-1.png'), // Crisp VCSG UUHF College/University emblem
            public_path('uploads/newjvbilogo.png'),
            public_path('logo/logo.png'),
            public_path('images/logo/logo.png'),
        ];

        foreach ($candidates as $candidate) {
            if (file_exists($candidate)) {
                return $candidate;
            }
        }

        return null;
    }

    /**
     * Build plain text payload for Employee ID Card QR matching exact format:
     * College name :..
     * Employee UID:-
     * Name : ...
     * Father/Husband Name : ...
     * Designation : ...
     * Date of Birth : ...
     * Nature of Employment : ...
     * Unique ID : ...
     * Official Address : ...
     * Permanent Address : ...
     * Mobile Number : ...
     * Blood Group : ...
     * Identification Mark : ...
     *
     * @param Employee|array $data
     * @return string
     */
    public static function buildEmployeeQrText($data): string
    {
        if ($data instanceof Employee) {
            $prefix = $data->namePrefix->prefix_name ?? '';
            $fullName = trim($prefix . ' ' . $data->first_name . ' ' . $data->last_name);
            if (empty(trim($fullName))) {
                $fullName = trim(($data->user->first_name ?? '') . ' ' . ($data->user->last_name ?? ''));
            }
            if (empty(trim($fullName))) {
                $fullName = $data->full_name ?? 'N/A';
            }

            $fatherName = !empty($data->father_name) ? $data->father_name : (!empty($data->mother_name) ? $data->mother_name : 'N/A');
            $empUid = $data->staff_id ?: ($data->employee_id ?: ($data->user->username ?? ('EMP#' . $data->id)));

            $designation = $data->designation->designation_name ?? null;
            if (empty($designation) && !empty($data->designation_id)) {
                $designation = optional(\App\Models\designation::find($data->designation_id))->designation_name;
            }
            $designation = $designation ?: 'N/A';

            $college = optional($data->idCardSettings)->college_name
                ?: (optional($data->college)->name ?: 'V.C.S.G. Uttarakhand University of Horticulture & Forestry');

            $dob = 'N/A';
            if (!empty($data->date_of_birth)) {
                try {
                    $dob = \Carbon\Carbon::parse($data->date_of_birth)->format('d-m-Y');
                } catch (\Throwable $t) {
                    $dob = (string) $data->date_of_birth;
                }
            }

            $natureOfEmployment = optional($data->status)->status_title
                ?: (optional($data->employeeType)->name
                ?: ($data->employment_type ?? ($data->nature_of_employment ?? 'Regular')));

            $uniqueId = strtoupper(trim((string) ($data->user->username ?? ($data->staff_id ?? ($data->employee_id ?? 'N/A')))));
            if (empty($uniqueId)) {
                $uniqueId = 'N/A';
            }

            $officialAddress = 'V.C.S.G. Uttrakhand University of Horticulture and Forestry, Bharsar, Pauri Garhwal, Uttrakhand-246 123';

            $empAddr = $data->employee_address;
            $permParts = [];
            if ($empAddr) {
                $permParts = array_filter([
                    $empAddr->temp_address ?: ($empAddr->correspond_address ?: $empAddr->pres_address),
                    $empAddr->temp_city ?: ($empAddr->correspond_city ?: $empAddr->pres_city),
                    $empAddr->temp_state ?: ($empAddr->correspond_state ?: $empAddr->pres_state),
                    $empAddr->temp_zip_code ?: ($empAddr->correspond_zip_code ?: $empAddr->pres_zip_code),
                ]);
            }
            if (empty($permParts) && !empty($data->address)) {
                $permParts = array_filter([
                    $data->address,
                    $data->city,
                    $data->state,
                    $data->zip_code,
                ]);
            }
            $permanentAddress = !empty($permParts) ? implode(', ', $permParts) : 'N/A';

            $mobileNumber = $data->contact_no ?: ($data->user->contact_no ?? ($data->whatsapp_id ?? null));
            $mobileNumber = !empty(trim((string) $mobileNumber)) ? trim((string) $mobileNumber) : 'N/A';

            $bloodGroup = !empty(trim((string) $data->blood_group)) ? trim((string) $data->blood_group) : 'N/A';

            $identMarks = array_filter([$data->identification1, $data->identification2, $data->identification_mark ?? null]);
            $identMarks = array_unique(array_map('trim', $identMarks));
            $identificationMark = !empty($identMarks) ? implode(', ', $identMarks) : 'N/A';

            $lines = [
                'College name : ' . $college,
                'Employee UID:- ' . $empUid,
                'Name : ' . $fullName,
                'Father/Husband Name : ' . $fatherName,
                'Designation : ' . $designation,
                'Date of Birth : ' . $dob,
                'Nature of Employment : ' . $natureOfEmployment,
                'Unique ID : ' . $uniqueId,
                'Official Address : ' . $officialAddress,
                'Permanent Address : ' . $permanentAddress,
                'Mobile Number : ' . $mobileNumber,
                'Blood Group : ' . $bloodGroup,
                'Identification Mark : ' . $identificationMark,
            ];

            return implode("\n", $lines);
        }

        if (is_array($data)) {
            $college = $data['college_name'] ?? ($data['college'] ?? 'V.C.S.G. Uttarakhand University of Horticulture & Forestry');
            $empUid = $data['employee_uid'] ?? ($data['uid'] ?? ($data['staff_id'] ?? ($data['student_id'] ?? 'N/A')));
            $name = $data['name'] ?? ($data['full_name'] ?? 'N/A');
            $father = $data['father_name'] ?? ($data['father'] ?? ($data['husband_name'] ?? 'N/A'));
            $designation = $data['designation'] ?? ($data['course'] ?? 'N/A');
            $dob = $data['dob'] ?? ($data['date_of_birth'] ?? 'N/A');
            $nature = $data['nature_of_employment'] ?? ($data['employment_nature'] ?? ($data['status'] ?? 'Regular'));
            $uniqueId = $data['unique_id'] ?? ($data['uid'] ?? $empUid);
            $officialAddress = $data['official_address'] ?? 'V.C.S.G. Uttrakhand University of Horticulture and Forestry, Bharsar, Pauri Garhwal, Uttrakhand-246 123';
            $permanentAddress = $data['permanent_address'] ?? ($data['address'] ?? 'N/A');
            $mobile = $data['mobile_number'] ?? ($data['mobile_no'] ?? ($data['contact_no'] ?? 'N/A'));
            $blood = $data['blood_group'] ?? 'N/A';
            $ident = $data['identification_mark'] ?? 'N/A';

            $lines = [
                'College name : ' . $college,
                'Employee UID:- ' . $empUid,
                'Name : ' . $name,
                'Father/Husband Name : ' . $father,
                'Designation : ' . $designation,
                'Date of Birth : ' . $dob,
                'Nature of Employment : ' . $nature,
                'Unique ID : ' . $uniqueId,
                'Official Address : ' . $officialAddress,
                'Permanent Address : ' . $permanentAddress,
                'Mobile Number : ' . $mobile,
                'Blood Group : ' . $blood,
                'Identification Mark : ' . $ident,
            ];

            return implode("\n", $lines);
        }

        return (string) $data;
    }

    /**
     * Build plain text payload for Student ID Card QR.
     *
     * @param array $cardData
     * @return string
     */
    public static function buildQrText(array $cardData): string
    {
        $collegeLine = trim(
            ($cardData['college_name'] ?? '') .
            (!empty($cardData['college_city']) ? ', ' . $cardData['college_city'] : '')
        );

        $rawAddress = $cardData['permanent_address'] ?? 'N/A';
        $cleanedAddress = trim(preg_replace('/\s+/', ' ', $rawAddress));

        $lines = [
            'Name: ' . trim($cardData['name'] ?? ''),
            'Father: ' . trim($cardData['father_name'] ?? ''),
            'Student ID: ' . trim($cardData['student_id'] ?? ''),
            'DOB: ' . trim($cardData['dob'] ?? ''),
            'Course: ' . trim($cardData['course'] ?? ''),
            'College: ' . $collegeLine,
            'Address: ' . $cleanedAddress,
            'Mobile: ' . trim($cardData['mobile_no'] ?? 'N/A'),
            'Blood Group: ' . trim($cardData['blood_group'] ?? 'N/A'),
            'ID Mark: ' . trim($cardData['identification_mark'] ?? 'N/A'),
            'Emergency: ' . trim($cardData['emergency_no'] ?? 'N/A'),
        ];

        return implode("\n", $lines);
    }

    /**
     * Generate QR Code data URI for Employee with centered College logo.
     *
     * @param Employee $employee
     * @param int $scale
     * @param string $ecLevel ('M' recommended for optimal scanning and module density)
     * @param string|null $logoPath
     * @return string Data URI (data:image/png;base64,... or data:image/svg+xml;base64,...)
     */
    public static function generateQrDataUriForEmployee(Employee $employee, int $scale = 4, string $ecLevel = 'M', ?string $logoPath = null): string
    {
        $logoPath = $logoPath ?: self::resolveCollegeLogoPath($employee);
        $text = self::buildEmployeeQrText($employee);
        return self::renderQrDataUri($text, $scale, $ecLevel, $logoPath);
    }

    /**
     * Generate QR Code data URI (for array payload, Employee, or generic input).
     *
     * @param array|Employee $cardData
     * @param int $scale
     * @param string $ecLevel ('M' recommended for optimal scanning and module density)
     * @param string|null $logoPath
     * @return string Data URI (data:image/png;base64,... or data:image/svg+xml;base64,...)
     */
    public static function generateQrDataUri($cardData, int $scale = 4, string $ecLevel = 'M', ?string $logoPath = null): string
    {
        if ($cardData instanceof Employee) {
            return self::generateQrDataUriForEmployee($cardData, $scale, $ecLevel, $logoPath);
        }

        $logoPath = $logoPath ?: self::resolveCollegeLogoPath($cardData);
        $text = self::buildQrText((array) $cardData);
        return self::renderQrDataUri($text, $scale, $ecLevel, $logoPath);
    }

    /**
     * Render QR code as high-quality Data URI with centered College logo.
     * Generates PNG with centered college logo badge if GD is loaded,
     * or crystal-clear pure SVG Data URI with embedded logo badge if GD is not present.
     *
     * @param string $text
     * @param int $scale
     * @param string $ecLevel
     * @param string|null $logoPath
     * @return string
     */
    public static function renderQrDataUri(string $text, int $scale = 4, string $ecLevel = 'M', ?string $logoPath = null): string
    {
        $text = trim($text);
        if ($text === '') {
            $text = 'HRMS';
        }

        $logoPath = $logoPath ?: self::resolveCollegeLogoPath();

        // 1. If GD extension is available and DNS2D is loaded, try generating PNG with centered college logo
        if (class_exists('Milon\Barcode\DNS2D') && function_exists('imagecreate')) {
            try {
                $barcode = new DNS2D();
                if (method_exists($barcode, 'setStorPath')) {
                    $barcode->setStorPath(function_exists('public_path') ? public_path('uploads') : sys_get_temp_dir());
                }
                $rawPngBase64 = $barcode->getBarcodePNG($text, 'QRCODE,' . $ecLevel, $scale, $scale);
                if ($rawPngBase64) {
                    $qrRaw = base64_decode($rawPngBase64);
                    $qrImg = @imagecreatefromstring($qrRaw);

                    if ($qrImg) {
                        $qrW = imagesx($qrImg);
                        $qrH = imagesy($qrImg);

                        if ($logoPath && file_exists($logoPath)) {
                            $logoImg = null;
                            $info = @getimagesize($logoPath);
                            if ($info) {
                                switch ($info[2]) {
                                    case IMAGETYPE_PNG:
                                        $logoImg = @imagecreatefrompng($logoPath);
                                        break;
                                    case IMAGETYPE_JPEG:
                                        $logoImg = @imagecreatefromjpeg($logoPath);
                                        break;
                                    case IMAGETYPE_WEBP:
                                        if (function_exists('imagecreatefromwebp')) {
                                            $logoImg = @imagecreatefromwebp($logoPath);
                                        }
                                        break;
                                    case IMAGETYPE_GIF:
                                        $logoImg = @imagecreatefromgif($logoPath);
                                        break;
                                }
                            }
                            if (!$logoImg) {
                                $rawContent = @file_get_contents($logoPath);
                                if ($rawContent) {
                                    $logoImg = @imagecreatefromstring($rawContent);
                                }
                            }

                            if ($logoImg) {
                                $origW = imagesx($logoImg);
                                $origH = imagesy($logoImg);

                                // Target logo width: 14% of QR code width (covers only ~2% of total area, retaining full error correction headroom)
                                $targetW = (int) round($qrW * 0.14);
                                $targetH = (int) round($targetW * ($origH / max(1, $origW)));

                                $logoX = (int) round(($qrW - $targetW) / 2);
                                $logoY = (int) round(($qrH - $targetH) / 2);

                                // White circular background badge with protective quiet padding
                                $pad = max(2, (int) round($targetW * 0.08));
                                $badgeCenterX = (int) round($qrW / 2);
                                $badgeCenterY = (int) round($qrH / 2);
                                $badgeDiameter = max($targetW, $targetH) + ($pad * 2);

                                $white = imagecolorallocate($qrImg, 255, 255, 255);
                                imagefilledellipse($qrImg, $badgeCenterX, $badgeCenterY, $badgeDiameter, $badgeDiameter, $white);

                                // Clean 1px border ring around badge
                                $borderColor = imagecolorallocate($qrImg, 210, 230, 210);
                                imageellipse($qrImg, $badgeCenterX, $badgeCenterY, $badgeDiameter, $badgeDiameter, $borderColor);

                                imagealphablending($qrImg, true);
                                imagesavealpha($qrImg, true);

                                imagecopyresampled(
                                    $qrImg,
                                    $logoImg,
                                    $logoX,
                                    $logoY,
                                    0,
                                    0,
                                    $targetW,
                                    $targetH,
                                    $origW,
                                    $origH
                                );

                                imagedestroy($logoImg);
                            }
                        }

                        // Add clean white quiet-zone padding around QR canvas
                        $quietZone = 8;
                        $borderedW = $qrW + ($quietZone * 2);
                        $borderedH = $qrH + ($quietZone * 2);

                        $finalCanvas = imagecreatetruecolor($borderedW, $borderedH);
                        $bgWhite = imagecolorallocate($finalCanvas, 255, 255, 255);
                        imagefilledrectangle($finalCanvas, 0, 0, $borderedW, $borderedH, $bgWhite);

                        imagecopy($finalCanvas, $qrImg, $quietZone, $quietZone, 0, 0, $qrW, $qrH);
                        imagedestroy($qrImg);

                        ob_start();
                        imagepng($finalCanvas);
                        $finalPng = ob_get_clean();
                        imagedestroy($finalCanvas);

                        return 'data:image/png;base64,' . base64_encode($finalPng);
                    }
                }
            } catch (\Throwable $e) {
                // Fallback to SVG below
            }
        }

        // 2. Pure SVG generation using DNS2D
        $svg = null;
        if (class_exists('Milon\Barcode\DNS2D')) {
            try {
                $barcode = new DNS2D();
                if (method_exists($barcode, 'setStorPath')) {
                    $barcode->setStorPath(function_exists('public_path') ? public_path('uploads') : sys_get_temp_dir());
                }
                $svg = $barcode->getBarcodeSVG($text, 'QRCODE,' . $ecLevel, $scale, $scale);
            } catch (\Throwable $e) {
                $svg = null;
            }
        }

        // 3. Fallback: Pure direct QRcode class generation (zero external dependency)
        if (!$svg && class_exists('Milon\Barcode\QRcode')) {
            try {
                $qrcode = new \Milon\Barcode\QRcode($text, strtoupper($ecLevel));
                $bArray = $qrcode->getBarcodeArray();
                if (!empty($bArray['bcode'])) {
                    $numRows = $bArray['num_rows'];
                    $numCols = $bArray['num_cols'];
                    $w = $scale;
                    $h = $scale;
                    $svgWidth = round($numCols * $w, 3);
                    $svgHeight = round($numRows * $h, 3);
                    $svg = '<?xml version="1.0" standalone="no"?>' . "\n";
                    $svg .= '<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">' . "\n";
                    $svg .= '<svg width="' . $svgWidth . '" height="' . $svgHeight . '" viewBox="0 0 ' . $svgWidth . ' ' . $svgHeight . '" version="1.1" xmlns="http://www.w3.org/2000/svg">' . "\n";
                    $svg .= "\t<g id=\"elements\" fill=\"black\" stroke=\"none\">\n";
                    $y = 0;
                    for ($r = 0; $r < $numRows; ++$r) {
                        $x = 0;
                        for ($c = 0; $c < $numCols; ++$c) {
                            if ($bArray['bcode'][$r][$c] == 1) {
                                $svg .= "\t\t" . '<rect x="' . $x . '" y="' . $y . '" width="' . $w . '" height="' . $h . '" />' . "\n";
                            }
                            $x += $w;
                        }
                        $y += $h;
                    }
                    $svg .= "\t</g>\n</svg>\n";
                }
            } catch (\Throwable $e) {
                $svg = null;
            }
        }

        // 4. Logo overlay on SVG (if available)
        if ($svg) {
            if ($logoPath && file_exists($logoPath)) {
                try {
                    $ext = strtolower(pathinfo($logoPath, PATHINFO_EXTENSION));
                    $mime = in_array($ext, ['png', 'jpg', 'jpeg', 'svg', 'webp'])
                        ? ($ext === 'svg' ? 'image/svg+xml' : ($ext === 'png' ? 'image/png' : 'image/jpeg'))
                        : 'image/png';
                    $b64Logo = 'data:' . $mime . ';base64,' . base64_encode(file_get_contents($logoPath));

                    $badgeOverlay = '
<circle cx="50%" cy="50%" r="8.5%" fill="#ffffff" stroke="#c8dcc8" stroke-width="1"/>
<image href="' . $b64Logo . '" x="43%" y="43%" width="14%" height="14%" preserveAspectRatio="xMidYMid meet"/>
</svg>';
                    $svg = str_replace('</svg>', $badgeOverlay, $svg);
                } catch (\Throwable $t) {
                    // Ignore logo overlay error
                }
            }
            return 'data:image/svg+xml;base64,' . base64_encode($svg);
        }

        // 5. Ultimate fallback: Online QR Server image URL
        return 'https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=' . rawurlencode($text);
    }
}

// Ensure alias for backward compatibility with CollegeIdCardAuthorityController
namespace App\Services;

class_alias(\App\Service\EmployeeCardQrService::class, 'App\Services\StudentIdCardQrService');
class_alias(\App\Service\EmployeeCardQrService::class, 'App\Services\EmployeeCardQrService');
class_alias(\App\Service\EmployeeCardQrService::class, 'App\Service\StudentIdCardQrService');
