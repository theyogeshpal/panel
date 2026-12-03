<?php

namespace App\Http\Controllers\NOC;

use App\Http\Controllers\Controller;
use App\Models\NocApplication;
use Illuminate\Http\Request;

class VcNocController extends Controller
{
    public function __construct()
    {
        $this->middleware('auth');
    }

    protected function checkAccess()
    {
        if (!NocApplication::canAccessVc()) {
            abort(403, 'You do not have permission to access the Vice Chancellor (VC) NOC portal.');
        }
    }

    public function index(Request $request)
    {
        $this->checkAccess();

        $tab = $request->get('tab', 'pending');
        $query = NocApplication::with(['employee.designation', 'employee.department', 'employee.college', 'logs']);

        if ($tab === 'pending') {
            $query->where('status', NocApplication::STATUS_FORWARDED_VC);
        } elseif ($tab === 'approved') {
            $query->whereIn('status', [
                NocApplication::STATUS_APPROVED_VC,
                NocApplication::STATUS_FORWARDED_ADMIN,
                NocApplication::STATUS_ISSUED,
            ]);
        } elseif ($tab === 'rejected') {
            $query->where('status', NocApplication::STATUS_REJECTED_VC);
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

        $countPending = NocApplication::where('status', NocApplication::STATUS_FORWARDED_VC)->count();
        $countApproved = NocApplication::whereIn('status', [
            NocApplication::STATUS_APPROVED_VC,
            NocApplication::STATUS_FORWARDED_ADMIN,
            NocApplication::STATUS_ISSUED,
        ])->count();
        $countRejected = NocApplication::where('status', NocApplication::STATUS_REJECTED_VC)->count();
        $countAll = NocApplication::count();

        return view('noc.vc.index', compact('applications', 'tab', 'countPending', 'countApproved', 'countRejected', 'countAll'));
    }

    public function approve(Request $request, $id)
    {
        $this->checkAccess();

        $application = NocApplication::findOrFail($id);

        if ($application->status !== NocApplication::STATUS_FORWARDED_VC) {
            return redirect()->back()->with('error', 'This application is not pending for VC approval.');
        }

        $application->update([
            'status'         => NocApplication::STATUS_APPROVED_VC,
            'vc_remarks'     => $request->remarks,
            'vc_approved_at' => now(),
        ]);

        $application->logAction('Approved by VC', NocApplication::STATUS_APPROVED_VC, $request->remarks ?: 'Approved by Hon. Vice Chancellor.');

        return redirect()->back()->with('success', "Application {$application->application_number} has been approved by the Hon. Vice Chancellor (VC). The Registrar can now forward it to the Admin.");
    }

    public function reject(Request $request, $id)
    {
        $this->checkAccess();

        $request->validate([
            'rejection_remarks' => 'required|string|min:5|max:1000',
        ], [
            'rejection_remarks.required' => 'A rejection reason / remarks is required.',
            'rejection_remarks.min'      => 'Please provide a clear reason with at least 5 characters.',
        ]);

        $application = NocApplication::findOrFail($id);

        if ($application->status !== NocApplication::STATUS_FORWARDED_VC) {
            return redirect()->back()->with('error', 'This application is not pending for VC approval.');
        }

        $application->update([
            'status'            => NocApplication::STATUS_REJECTED_VC,
            'vc_reject_remarks' => $request->rejection_remarks,
            'vc_rejected_at'    => now(),
        ]);

        $application->logAction('Rejected by VC', NocApplication::STATUS_REJECTED_VC, $request->rejection_remarks);

        return redirect()->back()->with('warning', "Application {$application->application_number} has been rejected by the Hon. Vice Chancellor. The reason has been recorded on the employee portal.");
    }
}
