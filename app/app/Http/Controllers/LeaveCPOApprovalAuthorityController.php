<?php


namespace App\Http\Controllers;

use App\Models\LeaveCPOApprovalAuthority;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class LeaveCPOApprovalAuthorityController extends Controller
{
    public function index()
    {
        // Colleges
        $colleges = DB::table('colleges')
            ->get()
            ->keyBy('id');

        // Employees (WITH FULL NAME)
        $employees = DB::table('employees')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->select(
                'employees.id',
                'employees.first_name',
                'employees.last_name',
                'name_prefixes.prefix_name'
            )
            ->get()
            ->keyBy('id');

        // Main Data
        $records = DB::table('leave_cpo_approval_authority')->get();

        foreach ($records as $item) {

            // ================= CPO =================
            $cpoCollegeIds = explode(',', $item->cpo_college_id ?? '');
            $item->cpo_college_name = collect($cpoCollegeIds)
                ->map(fn($id) => $colleges[$id]->name ?? null)
                ->filter()
                ->implode(', ');

            $emp3 = $employees[$item->cpo_employee_id] ?? null;
            $item->cpo_employee_name = $emp3
                ? ($emp3->prefix_name . ' ' . $emp3->first_name . ' ' . $emp3->last_name)
                : null;
        }

        return view('organization.leave_approval_authority.cpo.index', compact('colleges', 'records'));
    }
    public function store(Request $request)
    {
        $request->validate([
            'cpo_college_id' => 'required',
            'cpo_employee_id' => 'required',
        ]);

        // dd($request->all());
        $colleges = $request->cpo_college_id ?? [];
        $duplicateColleges = [];

        foreach ($colleges as $collegeId) {

            $exists = LeaveCPOApprovalAuthority::whereRaw("FIND_IN_SET(?, cpo_college_id)",[$collegeId])->exists();

            if ($exists) {

                // College name fetch
                $collegeName = DB::table('colleges')
                    ->where('id', $collegeId)
                    ->value('name');

                    $duplicateColleges[] = $collegeName;
            }
        }

        // ✅ Loop ke baad check karo
        if (!empty($duplicateColleges)) {
            return back()->with('error','CPO already assigned for college(s): ' . implode(', ', $duplicateColleges)
            );
        }
        LeaveCPOApprovalAuthority::create([
            'cpo_college_id' => implode(',', $request->cpo_college_id),
            'cpo_employee_id' => $request->cpo_employee_id,
        ]);

        return redirect()->route('authority.leave_approval_authority.cpo.index')->with('success', 'Data Added successfully!');
    }


    // Show the form to edit an existing Type
    public function edit($id)
    {
        $colleges = DB::table('colleges')->get();
        $data = LeaveCPOApprovalAuthority::findOrFail($id);
        return view('organization.leave_approval_authority.cpo.edit', compact('data','colleges'));
    }

    // Update the specified Type
    public function update(Request $request, $id)
    {
        $request->validate([
            'cpo_college_id' => 'required',
            'cpo_employee_id' => 'required',
        ]);
        

        $colleges = $request->cpo_college_id ?? [];
        $duplicateColleges = [];

        foreach ($colleges as $collegeId) {

            $exists = LeaveCPOApprovalAuthority::whereRaw("FIND_IN_SET(?, cpo_college_id)",[$collegeId])
            ->where('id', '!=', $id)
            ->exists();

            if ($exists) {

                // College name fetch
                $collegeName = DB::table('colleges')
                    ->where('id', $collegeId)
                    ->value('name');

                $duplicateColleges[] = $collegeName;
            }
        }

        // ✅ Loop ke baad check karo
        if (!empty($duplicateColleges)) {
            return back()->with('error','CPO already assigned for college(s): ' . implode(', ', $duplicateColleges)
            );
        }

        $data = LeaveCPOApprovalAuthority::findOrFail($id);
        $data->update([
            'cpo_college_id' => implode(',', $request->cpo_college_id),
            'cpo_employee_id' => $request->cpo_employee_id,
        ]);

        return redirect()->route('authority.leave_approval_authority.cpo.index')->with('success', 'Data updated successfully!');
    }

    // Delete the specified Type
    public function destroy($id)
    {
        $data = LeaveCPOApprovalAuthority::findOrFail($id);
        $data->delete();

        return redirect()->route('authority.leave_approval_authority.cpo.index')->with('success', 'Data deleted successfully!');
    }

}
