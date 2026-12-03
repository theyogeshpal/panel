<?php

namespace App\Http\Controllers\NOC;

use App\Http\Controllers\Controller;
use App\Models\NocApplication;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class RegistrarNocController extends Controller
{
    public function __construct()
    {
        $this->middleware('auth');
    }

    protected function checkAccess()
    {
        if (!NocApplication::canAccessRegistrar()) {
            abort(403, 'You do not have permission to access the Registrar NOC portal.');
        }
    }

    public function index(Request $request)
    {
        $this->checkAccess();

        $tab = $request->get('tab', 'pending');
        $query = NocApplication::with(['employee.designation', 'employee.department', 'employee.college', 'logs']);

        if ($tab === 'pending') {
            $query->where('status', NocApplication::STATUS_PENDING_REGISTRAR);
        } elseif ($tab === 'vc_approved') {
            $query->where('status', NocApplication::STATUS_APPROVED_VC);
        } elseif ($tab === 'rejected') {
            $query->where('status', NocApplication::STATUS_REJECTED_REGISTRAR);
        }
        // If tab is 'all', no status filter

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

        $countPending = NocApplication::where('status', NocApplication::STATUS_PENDING_REGISTRAR)->count();
        $countVcApproved = NocApplication::where('status', NocApplication::STATUS_APPROVED_VC)->count();
        $countAll = NocApplication::count();

        return view('noc.registrar.index', compact('applications', 'tab', 'countPending', 'countVcApproved', 'countAll'));
    }

    public function forwardToVc(Request $request, $id)
    {
        $this->checkAccess();

        $application = NocApplication::findOrFail($id);

        if ($application->status !== NocApplication::STATUS_PENDING_REGISTRAR) {
            return redirect()->back()->with('error', 'This application is not pending with the Registrar.');
        }

        $application->update([
            'status'                    => NocApplication::STATUS_FORWARDED_VC,
            'registrar_forward_remarks' => $request->remarks,
            'registrar_forwarded_at'    => now(),
        ]);

        $application->logAction('Forwarded to VC', NocApplication::STATUS_FORWARDED_VC, $request->remarks ?: 'Forwarded to Hon. Vice Chancellor for consideration.');

        return redirect()->back()->with('success', "Application {$application->application_number} has been successfully forwarded to the Hon. Vice Chancellor (VC).");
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

        if ($application->status !== NocApplication::STATUS_PENDING_REGISTRAR) {
            return redirect()->back()->with('error', 'This application is not pending with the Registrar.');
        }

        $application->update([
            'status'                   => NocApplication::STATUS_REJECTED_REGISTRAR,
            'registrar_reject_remarks' => $request->rejection_remarks,
            'registrar_rejected_at'    => now(),
        ]);

        $application->logAction('Rejected by Registrar', NocApplication::STATUS_REJECTED_REGISTRAR, $request->rejection_remarks);

        return redirect()->back()->with('warning', "Application {$application->application_number} has been rejected by the Registrar. The reason has been recorded on the employee portal.");
    }

    public function forwardToAdmin(Request $request, $id)
    {
        $this->checkAccess();

        $application = NocApplication::findOrFail($id);

        if ($application->status !== NocApplication::STATUS_APPROVED_VC) {
            return redirect()->back()->with('error', 'Only applications approved by the VC can be forwarded to Admin.');
        }

        $application->update([
            'status'                      => NocApplication::STATUS_FORWARDED_ADMIN,
            'registrar_to_admin_remarks'  => $request->remarks,
            'forwarded_to_admin_at'       => now(),
        ]);

        $application->logAction('Forwarded to Admin', NocApplication::STATUS_FORWARDED_ADMIN, $request->remarks ?: 'VC approved application forwarded to Admin for final signed NOC issuance.');

        return redirect()->back()->with('success', "Application {$application->application_number} has been forwarded to Admin for final signed NOC issuance.");
    }
}
