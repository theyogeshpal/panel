<?php

namespace App\Http\Controllers;

use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AttestationFormApprovalAuthorityController extends Controller
{

    public function index()
    {
        $colleges = DB::table('colleges')->get();
        $employees = DB::table('employees')
        ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
        ->select(
                'employees.*',
                'name_prefixes.prefix_name',
        )
        ->get();

        $data = DB::table('attestation_form_approval_authority')->first();

        return view('attestation-form-authority.approval.index', compact('data','colleges','employees'));
    }


    public function store(Request $request)
    {
        $request->validate([
            'college_id' => 'required',
            'employee_id' => 'required',
        ]);

        $data = DB::table('attestation_form_approval_authority')->first();

        if ($data) {
            // Update existing record
            DB::table('attestation_form_approval_authority')
                ->where('id', $data->id)
                ->update([
                    'college_id' => $request->college_id,
                    'employee_id' => $request->employee_id,
                    'updated_at' => now(),
                ]);

            return redirect()->route('attestation.form.authority.approval.authority.index')->with('success', 'Data updated successfully.');
        } else {
            // Insert first record
            DB::table('attestation_form_approval_authority')->insert([
                'college_id' => $request->college_id,
                'employee_id' => $request->employee_id,
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            return redirect()->route('attestation.form.authority.approval.authority.index')->with('success', 'Data added successfully.');
        }
    }


}
