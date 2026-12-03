<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\CollegeDetail;
use App\Models\CollegeIdCardAuthority;
use App\Traits\FileUploader;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;
use Toastr;

class CollegeIdCardAuthorityController extends Controller
{
    use FileUploader;

    public function __construct()
    {
        $this->title  = 'Identity Card Authority';
        $this->route  = 'admin.college-id-card-authority';
        $this->view   = 'admin.id-card-authority';
        $this->path   = 'authority-signatures';
        $this->access = 'college-id-card-authority';

        // Restrict to admins / super admins (is_admin == 1 or college-admin role)
        $this->middleware(function ($request, $next) {
            $user = auth()->user();
            if (! $user) {
                return redirect()->route('login');
            }

            $isAdmin = $user->is_admin == 1 || $user->hasRole(['Super Admin', 'super-admin', 'College Admin', 'college-admin']);
            if (! $isAdmin) {
                abort(403, 'Unauthorized action.');
            }

            return $next($request);
        });
    }

    /**
     * Display a listing of the resource with creation form.
     */
    public function index()
    {
        $data['title']  = $this->title;
        $data['route']  = $this->route;
        $data['view']   = $this->view;
        $data['path']   = $this->path;
        $data['access'] = $this->access;

        $user = auth()->user();

        // If college admin, scope college choices if applicable; super admins see all
        if ($user->college_id && ! ($user->is_admin == 1 || $user->hasRole(['Super Admin', 'super-admin']))) {
            $data['colleges'] = CollegeDetail::where('status', 1)
                ->where(function ($q) use ($user) {
                    $q->where('college_id', $user->college_id)
                      ->orWhere('id', $user->college_id);
                })->get();
            $data['rows'] = CollegeIdCardAuthority::with('college')
                ->whereHas('college', function ($q) use ($user) {
                    $q->where('college_id', $user->college_id)
                      ->orWhere('id', $user->college_id);
                })->latest()->get();
        } else {
            $data['colleges'] = CollegeDetail::where('status', 1)->get();
            $data['rows'] = CollegeIdCardAuthority::with('college')->latest()->get();
        }

        return view($this->view . '.index', $data);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $request->validate([
            'college_id'     => 'required|exists:colleges,id|unique:college_id_card_authorities,college_id',
            'authority_name' => 'required|string|max:191',
            'signature'      => 'required|image|mimes:png,jpg,jpeg|max:2048',
        ], [
            'college_id.unique'     => 'An issuing authority is already configured for this college. Edit the existing configuration instead.',
            'signature.mimes'       => 'The signature must be an image (PNG recommended with transparent background).',
            'signature.max'         => 'The signature file size must not exceed 2MB (2048 KB).',
        ]);

        $authority = new CollegeIdCardAuthority();
        $authority->college_id     = $request->college_id;
        $authority->authority_name = $request->authority_name;

        if ($request->hasFile('signature')) {
            $authority->signature = $this->uploadMedia($request, 'signature', $this->path);
        }

        $authority->save();

        Toastr::success('Issuing authority configuration saved successfully.', 'Success');

        return redirect()->route($this->route . '.index');
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, $id)
    {
        $authority = CollegeIdCardAuthority::findOrFail($id);

        $request->validate([
            'college_id'     => 'required|exists:colleges,id|unique:college_id_card_authorities,college_id,' . $id,
            'authority_name' => 'required|string|max:191',
            'signature'      => 'nullable|image|mimes:png,jpg,jpeg|max:2048',
        ], [
            'college_id.unique' => 'An issuing authority is already configured for this college.',
            'signature.mimes'   => 'The signature must be an image (PNG recommended with transparent background).',
            'signature.max'     => 'The signature file size must not exceed 2MB (2048 KB).',
        ]);

        $authority->college_id     = $request->college_id;
        $authority->authority_name = $request->authority_name;

        // If new signature uploaded, upload new one first then delete old one safely
        if ($request->hasFile('signature')) {
            $oldSignature = $authority->signature;
            $newFileName  = $this->uploadMedia($request, 'signature', $this->path);

            if ($newFileName) {
                $authority->signature = $newFileName;

                // Safely remove previous signature file if exists and not used elsewhere
                if ($oldSignature && $oldSignature !== $newFileName) {
                    $oldFilePath = public_path('uploads/' . $this->path . '/' . $oldSignature);
                    $referencedElsewhere = CollegeIdCardAuthority::where('signature', $oldSignature)
                        ->where('id', '!=', $authority->id)
                        ->exists();

                    if (! $referencedElsewhere && File::isFile($oldFilePath)) {
                        File::delete($oldFilePath);
                    }
                }
            }
        }

        $authority->save();

        Toastr::success('Issuing authority configuration updated successfully.', 'Success');

        return redirect()->route($this->route . '.index');
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy($id)
    {
        $authority = CollegeIdCardAuthority::findOrFail($id);
        $signatureFile = $authority->signature;

        $authority->delete();

        // Remove signature file only if not referenced anywhere else
        if ($signatureFile) {
            $isReferenced = CollegeIdCardAuthority::where('signature', $signatureFile)->exists();
            $filePath = public_path('uploads/' . $this->path . '/' . $signatureFile);
            if (! $isReferenced && File::isFile($filePath)) {
                File::delete($filePath);
            }
        }

        Toastr::success('Issuing authority configuration deleted successfully.', 'Success');

        return redirect()->route($this->route . '.index');
    }

    /**
     * AJAX endpoint to retrieve formatted student ID card details & issuing authority.
     */
    public function getStudentData(Request $request)
    {
        $user = auth()->user();
        $studentId = $request->query('student_id');
        $collegeFilter = $request->query('college_id');

        if (!$studentId) {
            // Return list of students for search / selection
            $query = \App\User::where('userTypeId', 'st');

            if ($user->college_id && ! ($user->is_admin == 1 || $user->hasRole(['Super Admin', 'super-admin']))) {
                $query->where(function ($q) use ($user) {
                    $q->where('college_id', $user->college_id)
                      ->orWhere('institute', $user->college_id);
                });
            } elseif (!empty($collegeFilter)) {
                $selCol = CollegeDetail::find($collegeFilter);
                if ($selCol) {
                    $query->where(function ($q) use ($selCol) {
                        $q->where('college_id', $selCol->college_id)
                          ->orWhere('college_id', $selCol->id)
                          ->orWhere('institute', $selCol->college_id);
                    });
                }
            }

            $search = $request->query('q');
            if (!empty($search)) {
                $query->where(function ($q) use ($search) {
                    $q->where('userFname', 'like', "%{$search}%")
                      ->orWhere('userLname', 'like', "%{$search}%")
                      ->orWhere('student_id', 'like', "%{$search}%")
                      ->orWhere('roll_no', 'like', "%{$search}%")
                      ->orWhere('userMobile', 'like', "%{$search}%");
                });
            }

            $students = $query->select('id', 'userFname', 'userLname', 'student_id', 'roll_no', 'college_id', 'userMobile')
                ->latest('id')
                ->take(50)
                ->get()
                ->map(function ($s) {
                    $fullName = trim($s->userFname . ' ' . $s->userLname);
                    $code = $s->student_id ?: ($s->roll_no ?: "ID#{$s->id}");
                    $col = $s->college_id ? " ({$s->college_id})" : "";
                    return [
                        'id' => $s->id,
                        'text' => "{$fullName} [{$code}]{$col}",
                        'name' => $fullName,
                        'student_code' => $code,
                    ];
                });

            return response()->json(['results' => $students]);
        }

        $student = \App\User::where('userTypeId', 'st')->find($studentId);
        if (!$student) {
            return response()->json(['status' => false, 'message' => 'Student record not found.'], 404);
        }

        $cardData = $this->buildCardPayload($student);
        return response()->json(['status' => true, 'data' => $cardData]);
    }

    /**
     * AJAX endpoint to retrieve college-specific ID card preview with assigned authority and demo student data.
     */
    public function getCollegePreview(Request $request)
    {
        $collegeId = $request->query('college_id');
        if (empty($collegeId)) {
            return response()->json(['status' => false, 'message' => 'Please select a college.'], 400);
        }

        $college = CollegeDetail::find($collegeId);
        if (!$college) {
            $college = CollegeDetail::where('college_id', $collegeId)->first();
        }

        if (!$college) {
            return response()->json(['status' => false, 'message' => 'College record not found.'], 404);
        }

        $cardData = $this->buildCollegePreviewPayload($college);
        return response()->json(['status' => true, 'data' => $cardData]);
    }

    /**
     * Download College Demo Preview ID Card as PDF.
     */
    public function downloadPreviewPdf($college_id)
    {
        $college = CollegeDetail::findOrFail($college_id);
        $cardData = $this->buildCollegePreviewPayload($college);
        $student = null;

        $pdf = \Barryvdh\DomPDF\Facade\Pdf::loadView('admin.id-card-authority.pdf', compact('cardData', 'student'));
        $pdf->setPaper('a4', 'landscape');

        $fileName = 'DEMO_ID_Card_' . ($college->college_id ?: 'College_' . $college->id) . '.pdf';
        return $pdf->download($fileName);
    }

    /**
     * Helper to construct College-specific Preview ID Card with actual College & Authority data and Demo student data.
     */
    protected function buildCollegePreviewPayload(CollegeDetail $college)
    {
        $collegeName = $college->name ?? $college->college_name;
        $collegeCity = $college->city ?? '';
        $collegeAddress = $college->address ?? '';
        $collegeState = $college->state ?? 'Uttarakhand';

        // Resolve Assigned Authority by exact college ID foreign key
        $authority = CollegeIdCardAuthority::where('college_id', $college->id)->first();

        $authorityName = $authority ? $authority->authority_name : 'DEAN, ' . ($college->college_id ?? 'COF');
        $authoritySignatureUrl = null;
        $authoritySignatureExists = false;

        if ($authority && $authority->signature && File::isFile(public_path('uploads/' . $this->path . '/' . $authority->signature))) {
            $authoritySignatureUrl = url('uploads/' . $this->path . '/' . $authority->signature);
            $authoritySignatureExists = true;
        }

        // University Logo
        $logoUrl = asset('images/logo-1.png');

        // Sample avatar for preview
        $avatarUrl = asset('dashboard/images/user/avatar-2.jpg');

        return [
            'is_demo'                  => true,
            'college_id'               => $college->id,
            'college_code'             => $college->college_id ?? '',
            'college_name'             => $collegeName,
            'college_city'             => $collegeCity,
            'college_address'          => $collegeAddress,
            'college_state'            => $collegeState,
            'name'                     => 'Demo Student',
            'father_name'              => 'Demo Father',
            'student_id'               => 'DEMO-2026-001',
            'dob'                      => '15/08/2004',
            'course'                   => 'B.Sc. Forestry',
            'photo_url'                => $avatarUrl,
            'signature_url'            => null,
            'has_student_signature'    => false,
            'permanent_address'        => 'Demo Village, Demo Post Office, Demo District, Uttarakhand',
            'mobile_no'                => '0000000000',
            'blood_group'              => 'O+',
            'identification_mark'      => 'Demo Identification Mark',
            'emergency_no'             => '0000000000',
            'authority_name'           => $authorityName,
            'authority_signature_url'  => $authoritySignatureUrl,
            'has_authority_signature'  => $authoritySignatureExists,
            'university_logo_url'      => $logoUrl,
            'university_name'          => 'V.C.S.G. Uttarakhand University of Horticulture & Forestry, Bharsar',
            'website'                  => 'www.vcsguuhf.ac.in',
        ];
    }

    /**
     * Download Student ID Card as genuine PDF containing Front & Back sides.
     */
    public function downloadPdf($id)
    {
        $student = \App\User::where('userTypeId', 'st')->findOrFail($id);
        $cardData = $this->buildCardPayload($student);

        $pdf = \Barryvdh\DomPDF\Facade\Pdf::loadView('admin.id-card-authority.pdf', compact('cardData', 'student'));
        $pdf->setPaper('a4', 'landscape');

        $fileName = 'Student_ID_Card_' . ($cardData['student_id'] ?: $student->id) . '.pdf';
        return $pdf->download($fileName);
    }

    /**
     * Helper to construct exact ID Card attributes from database records.
     */
    public function buildCardPayload(\App\User $student)
    {
        // 1. Resolve College
        $college = null;
        if (!empty($student->college_id)) {
            $college = CollegeDetail::where('college_id', $student->college_id)->first()
                ?? CollegeDetail::find($student->college_id);
        }
        if (!$college && !empty($student->institute)) {
            $college = CollegeDetail::where('college_id', $student->institute)->first()
                ?? CollegeDetail::find($student->institute);
        }

        // College Name, Address & City
        $collegeName = $college ? ($college->name ?? $college->college_name) : 'College of Forestry';
        $collegeCity = $college ? ($college->city ?? '') : 'Ranichauri';
        $collegeAddress = $college ? ($college->address ?? '') : 'Ranichauri, Tehri Garhwal - 249199, Uttarakhand, India';
        $collegeState = $college ? ($college->state ?? 'Uttarakhand') : 'Uttarakhand';

        // 2. Resolve Issuing Authority
        $authority = null;
        if ($college) {
            $authority = CollegeIdCardAuthority::where('college_id', $college->id)->first();
        }

        $authorityName = $authority ? $authority->authority_name : 'DEAN, ' . ($college ? ($college->college_id ?? 'COF') : 'COF');
        $authoritySignatureUrl = null;
        $authoritySignatureExists = false;

        if ($authority && $authority->signature && File::isFile(public_path('uploads/' . $this->path . '/' . $authority->signature))) {
            $authoritySignatureUrl = url('uploads/' . $this->path . '/' . $authority->signature);
            $authoritySignatureExists = true;
        }

        // 3. Resolve Student Photo
        $studentPhotoUrl = null;
        $photoCandidates = [
            'uploads/student/photo/' . $student->userPhoto,
            'uploads/photos/' . $student->userPhoto,
            'uploads/user/' . $student->userPhoto,
            'uploads/student/' . $student->userPhoto,
            $student->userPhoto,
        ];
        foreach ($photoCandidates as $rel) {
            if (!empty($student->userPhoto) && File::isFile(public_path($rel)))
            {
                $studentPhotoUrl = url($rel);
                break;
            }
        }
        //dd($studentPhotoUrl);
        if (!$studentPhotoUrl) {
            $defaultAvatar = 'dashboard/images/user/avatar-2.jpg';
            $studentPhotoUrl = File::isFile(public_path($defaultAvatar)) ? asset($defaultAvatar) : asset('images/logo-1.png');
        }

        // 4. Resolve Student Signature
        $studentSignatureUrl = null;
        $studentSignatureExists = false;
        $sigCandidates = [
            'uploads/student/signature/' . $student->signature,
            'uploads/signatures/' . $student->signature,
            'uploads/student/' . $student->signature,
            'uploads/user/' . $student->signature,
            $student->signature,
        ];
        foreach ($sigCandidates as $rel) {
            if (!empty($student->signature) && File::isFile(public_path($rel))) {
                $studentSignatureUrl = url($rel);
                $studentSignatureExists = true;
                break;
            }
        }

        // 5. Course / Degree Resolution
        $courseName = '';
        if (!empty($student->degree)) {
            $degObj = \Illuminate\Support\Facades\DB::table('master_degrees')->where('id', $student->degree)->first();
            if ($degObj && !empty($degObj->name)) {
                $courseName = $degObj->name;
            } else {
                $courseName = $student->degree;
            }
        }
        if (empty($courseName) && !empty($student->diciplineId)) {
            $discObj = \Illuminate\Support\Facades\DB::table('diciplines')->where('id', $student->diciplineId)->first();
            if ($discObj && !empty($discObj->dicipline)) {
                $courseName = $discObj->dicipline;
            }
        }
        if (empty($courseName)) {
            $courseName = 'B.Sc. Forestry';
        }

        // 6. University Logo
        $logoUrl = asset('images/logo-1.png');

        // 7. Date of Birth formatting (DD/MM/YYYY)
        $dobFormatted = '';
        if (!empty($student->userDoB)) {
            try {
                $dobFormatted = \Carbon\Carbon::parse($student->userDoB)->format('d/m/Y');
            } catch (\Exception $e) {
                $dobFormatted = $student->userDoB;
            }
        }

        // 8. Father Name
        $fatherName = $student->userFathersName ?: ($student->father_name ?: '');

        // 9. Full Name
        $studentName = trim($student->userTitle . ' ' . $student->userFname . ' ' . $student->userLname);

        // 10. Student ID
        $studentCode = $student->student_id ?: ($student->roll_no ?: $student->id);

        $payload = [
            'id'                       => $student->id,
            'name'                     => $studentName,
            'father_name'              => $fatherName,
            'student_id'               => $studentCode,
            'dob'                      => $dobFormatted,
            'course'                   => $courseName,
            'photo_url'                => $studentPhotoUrl,
            'signature_url'            => $studentSignatureUrl,
            'has_student_signature'    => $studentSignatureExists,
            'college_id'               => $college ? $college->id : null,
            'college_code'             => $college ? $college->college_id : '',
            'college_name'             => $collegeName,
            'college_city'             => $collegeCity,
            'college_address'          => $collegeAddress,
            'college_state'            => $collegeState,
            'permanent_address'        => (!empty($student->userAddressPermanent) && $student->userAddressPermanent !== 'N/A') ? $student->userAddressPermanent : '--',
            'mobile_no'                => (!empty($student->userMobile) || !empty($student->userPhone)) ? ($student->userMobile ?: $student->userPhone) : '--',
            'blood_group'              => (!empty($student->userBloodGroup) && $student->userBloodGroup !== 'N/A') ? $student->userBloodGroup : '--',
            'identification_mark'      => (!empty($student->identification_mark) && $student->identification_mark !== 'N/A') ? $student->identification_mark : '--',
            'emergency_no'             => (!empty($student->emergency_phone) || !empty($student->mother_phone) || !empty($student->father_phone)) ? ($student->emergency_phone ?: ($student->mother_phone ?: $student->father_phone)) : '--',
            'authority_name'           => $authorityName,
            'authority_signature_url'  => $authoritySignatureUrl,
            'has_authority_signature'  => $authoritySignatureExists,
            'university_logo_url'      => $logoUrl,
            'university_name'          => 'V.C.S.G. Uttarakhand University of Horticulture & Forestry, Bharsar',
            'website'                  => 'www.vcsguuhf.ac.in',
        ];

        // Generate dynamic QR Code with Level H error correction & centered University logo
        $payload['qr_code_data_uri'] = \App\Services\StudentIdCardQrService::generateQrDataUri($payload);

        return $payload;
    }
}
