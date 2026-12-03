<?php

namespace App\Http\Controllers\NOC;

use App\Http\Controllers\Controller;
use App\Models\Employee;
use App\Models\NocApplication;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\File;

class NocApplicationController extends Controller
{
    public function __construct()
    {
        $this->middleware('auth');
    }

    protected function getEmployee()
    {
        $user = Auth::user();
        if ($user->employee) {
            return $user->employee;
        }
        return Employee::where('id', $user->id)->orWhere('email', $user->email)->first();
    }

    public function index(Request $request)
    {
        $employee = $this->getEmployee();
        $employeeId = $employee ? $employee->id : 0;

        $query = NocApplication::with(['employee.designation', 'employee.department', 'logs'])
            ->where('employee_id', $employeeId);

        // Tab filter
        $tab = $request->get('tab', 'all');
        if ($tab === 'in_process') {
            $query->whereIn('status', [
                NocApplication::STATUS_PENDING_REGISTRAR,
                NocApplication::STATUS_FORWARDED_VC,
                NocApplication::STATUS_APPROVED_VC,
                NocApplication::STATUS_FORWARDED_ADMIN,
            ]);
        } elseif ($tab === 'reject') {
            $query->whereIn('status', [
                NocApplication::STATUS_REJECTED_REGISTRAR,
                NocApplication::STATUS_REJECTED_VC,
            ]);
        } elseif ($tab === 'issued') {
            $query->where('status', NocApplication::STATUS_ISSUED);
        }

        // Search filter
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('application_number', 'LIKE', "%{$search}%")
                  ->orWhere('title', 'LIKE', "%{$search}%");
            });
        }

        $applications = $query->orderBy('created_at', 'desc')->paginate(15);

        // Tab counters
        $countAll = NocApplication::where('employee_id', $employeeId)->count();
        $countInProcess = NocApplication::where('employee_id', $employeeId)
            ->whereIn('status', [
                NocApplication::STATUS_PENDING_REGISTRAR,
                NocApplication::STATUS_FORWARDED_VC,
                NocApplication::STATUS_APPROVED_VC,
                NocApplication::STATUS_FORWARDED_ADMIN,
            ])->count();
        $countReject = NocApplication::where('employee_id', $employeeId)
            ->whereIn('status', [
                NocApplication::STATUS_REJECTED_REGISTRAR,
                NocApplication::STATUS_REJECTED_VC,
            ])->count();
        $countIssued = NocApplication::where('employee_id', $employeeId)
            ->where('status', NocApplication::STATUS_ISSUED)->count();

        return view('noc.employee.index', compact('applications', 'employee', 'tab', 'countAll', 'countInProcess', 'countReject', 'countIssued'));
    }

    public function inProcess(Request $request)
    {
        $request->merge(['tab' => 'in_process']);
        return $this->index($request);
    }

    public function rejected(Request $request)
    {
        $request->merge(['tab' => 'reject']);
        return $this->index($request);
    }

    public function issued(Request $request)
    {
        $request->merge(['tab' => 'issued']);
        return $this->index($request);
    }

    public function create()
    {
        if (NocApplication::canAccessAdmin()) {
            return redirect()->route('noc.admin.pending-issuance');
        }
        $employee = $this->getEmployee();
        return view('noc.employee.create', compact('employee'));
    }

    public function store(Request $request)
    {
        if (NocApplication::canAccessAdmin()) {
            return redirect()->route('noc.admin.pending-issuance');
        }

        $request->validate([
            'title'              => 'required|string|max:255',
            'description'        => 'nullable|string|max:500',
            'submitted_document' => 'required|file|mimes:pdf|max:10240', // 10 MB limit
        ], [
            'title.required'              => 'The title / purpose is required (e.g., Passport, Higher Studies, Job Application).',
            'description.max'             => 'The brief description must not exceed 500 characters.',
            'submitted_document.required' => 'An application letter or required format PDF document is required.',
            'submitted_document.mimes'    => 'Only PDF format documents are allowed.',
            'submitted_document.max'      => 'The PDF file size must not exceed 10 MB.',
        ]);

        $employee = $this->getEmployee();
        if (!$employee) {
            return redirect()->back()->with('error', 'Employee record not found. Please contact HR or the Administrator.');
        }

        $file = $request->file('submitted_document');
        $uploadDir = public_path('uploads/noc_documents');
        if (!File::exists($uploadDir)) {
            File::makeDirectory($uploadDir, 0777, true, true);
        }

        $appNumber = NocApplication::generateApplicationNumber();
        $cleanName = preg_replace('/[^A-Za-z0-9_\-]/', '_', $employee->first_name ?? 'emp');
        $fileName = 'app_' . $cleanName . '_' . time() . '.' . $file->getClientOriginalExtension();
        $file->move($uploadDir, $fileName);

        $application = NocApplication::create([
            'application_number'  => $appNumber,
            'employee_id'         => $employee->id,
            'user_id'             => Auth::id(),
            'title'               => $request->title,
            'description'         => $request->description,
            'application_date'    => now()->toDateString(),
            'submitted_document'  => $fileName,
            'status'              => NocApplication::STATUS_PENDING_REGISTRAR,
        ]);

        $application->logAction('Submitted Application', NocApplication::STATUS_PENDING_REGISTRAR, 'Application submitted by employee.');

        return redirect()->route('noc.my-applications')->with('success', "Your NOC Application has been successfully submitted! Application No: {$appNumber}. It is now pending review by the Registrar.");
    }

    public function show($id)
    {
        $application = NocApplication::with(['employee.designation', 'employee.department', 'employee.college', 'logs.user', 'issuedBy'])->findOrFail($id);

        if (request()->ajax() || request()->wantsJson()) {
            return response()->json([
                'success'     => true,
                'application' => $application,
                'logs'        => $application->logs,
            ]);
        }

        return view('noc.partials.show_modal_content', compact('application'));
    }

    public function downloadSubmittedDoc($id)
    {
        $application = NocApplication::findOrFail($id);
        $filePath = public_path('uploads/noc_documents/' . $application->submitted_document);

        if (!File::exists($filePath)) {
            return redirect()->back()->with('error', 'The original submitted document was not found on the server.');
        }

        return response()->file($filePath, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'inline; filename="NOC_Application_' . $application->application_number . '.pdf"',
        ]);
    }

    public function downloadSignedDoc($id)
    {
        $application = NocApplication::findOrFail($id);

        if ($application->status !== NocApplication::STATUS_ISSUED || empty($application->signed_noc_document)) {
            return redirect()->back()->with('error', 'The final NOC can only be downloaded once it has been issued and the signed document is attached.');
        }

        $filePath = public_path('uploads/noc_documents/' . $application->signed_noc_document);

        if (!File::exists($filePath)) {
            return redirect()->back()->with('error', 'The signed NOC PDF was not found on the server. Please contact the Administrator.');
        }

        return response()->download($filePath, 'Issued_NOC_' . $application->application_number . '.pdf');
    }
}
