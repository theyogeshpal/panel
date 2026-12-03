<?php

namespace App\Http\Controllers\NOC;

use App\Http\Controllers\Controller;
use App\Models\NocApplication;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\File;

class AdminNocController extends Controller
{
    public function __construct()
    {
        $this->middleware('auth');
    }

    protected function checkAccess()
    {
        if (!NocApplication::canAccessAdmin()) {
            abort(403, 'You do not have permission to access the Admin NOC Management portal.');
        }
    }

    public function index(Request $request)
    {
        $this->checkAccess();

        $tab = $request->get('tab', 'pending');
        $query = NocApplication::with(['employee.designation', 'employee.department', 'employee.college', 'logs', 'issuedBy']);

        if ($tab === 'pending') {
            $query->where('status', NocApplication::STATUS_FORWARDED_ADMIN);
        } elseif ($tab === 'issued') {
            $query->where('status', NocApplication::STATUS_ISSUED);
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('application_number', 'LIKE', "%{$search}%")
                  ->orWhere('title', 'LIKE', "%{$search}%")
                  ->orWhereHas('employee', function ($eq) use ($search) {
                      $eq->where('first_name', 'LIKE', "%{$search}%")
                         ->orWhere('last_name', 'LIKE', "%{$search}%")
                         ->orWhere('staff_id', 'LIKE', "%{$search}%");
                  });
            });
        }

        $applications = $query->orderBy('created_at', 'desc')->paginate(15);

        $countPending = NocApplication::where('status', NocApplication::STATUS_FORWARDED_ADMIN)->count();
        $countIssued = NocApplication::where('status', NocApplication::STATUS_ISSUED)->count();
        $countAll = NocApplication::count();

        return view('noc.admin.index', compact('applications', 'tab', 'countPending', 'countIssued', 'countAll'));
    }

    public function issueNoc(Request $request, $id)
    {
        $this->checkAccess();

        $request->validate([
            'hard_copy_confirmed' => 'required|accepted',
            'final_noc_pdf'       => 'required|file|mimes:pdf|max:10240', // 10 MB limit
            'issue_date'          => 'required|date',
            'admin_remarks'       => 'nullable|string|max:1000',
        ], [
            'hard_copy_confirmed.required' => 'Hard copy delivery confirmation is required.',
            'hard_copy_confirmed.accepted' => 'Please confirm that the official hard copy has been prepared or delivered.',
            'final_noc_pdf.required'       => 'Uploading the final signed NOC PDF document is required.',
            'final_noc_pdf.mimes'          => 'Only PDF format documents are accepted.',
            'final_noc_pdf.max'            => 'The signed NOC PDF file size must not exceed 10 MB.',
            'issue_date.required'          => 'The NOC issue date is required.',
        ]);

        $application = NocApplication::findOrFail($id);

        if ($application->status !== NocApplication::STATUS_FORWARDED_ADMIN) {
            return redirect()->back()->with('error', 'This application is not available for final NOC issuance.');
        }

        $file = $request->file('final_noc_pdf');
        $uploadDir = public_path('uploads/noc_documents');
        if (!File::exists($uploadDir)) {
            File::makeDirectory($uploadDir, 0777, true, true);
        }

        $fileName = 'signed_noc_' . $application->application_number . '_' . time() . '.' . $file->getClientOriginalExtension();
        $file->move($uploadDir, $fileName);

        $application->update([
            'status'              => NocApplication::STATUS_ISSUED,
            'hard_copy_confirmed' => true,
            'signed_noc_document' => $fileName,
            'noc_issue_date'      => $request->issue_date,
            'admin_remarks'       => $request->admin_remarks,
            'issued_by_user_id'   => Auth::id(),
            'issued_at'           => now(),
        ]);

        $application->logAction('Issued NOC', NocApplication::STATUS_ISSUED, $request->admin_remarks ?: 'Final signed NOC issued with physical copy delivery confirmation.');

        return redirect()->back()->with('success', "Final Signed NOC for application {$application->application_number} has been successfully issued! The applicant can now download the certificate.");
    }
}
