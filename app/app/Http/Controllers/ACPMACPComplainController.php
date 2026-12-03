<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ACPMACPComplainController extends Controller
{

    public function index()
    {


        $data = DB::table('empoyee_acp_macp_complain_details')->where('employee_id', auth()->user()->id)->get();



        return view('acp-macp.complain.index', compact('data'));
    }


    public function store(Request $request)
    {
        // dd($request->all());
        // Validate the input
        $request->validate([
            'date_of_issue_of_charge_sheet' => 'required',
            'decision_date' => 'required',
            'punishment_awarded' => 'required',
            'other_details' => 'nullable',




        ]);
        // Check if a ACP/MACP Complain with the same name and category already exists
        // $exists = DB::table('empoyee_acp_macp_complain_details')
        //     ->where('level', $request->level)
        //     ->where('duty_name', $request->duty_name)
        //     ->exists();

        // if ($exists) {
        //     return redirect()->route('employee.acp.macp.complain.index')->with('error', 'ACP/MACP Complain already exists for this category.');
        // }



        DB::table('empoyee_acp_macp_complain_details')->insert([
            'date_of_issue_of_charge_sheet' => $request->date_of_issue_of_charge_sheet,
            'decision_date' => $request->decision_date,
            'punishment_awarded' => $request->punishment_awarded,
            'other_details' => $request->other_details,

            'employee_id' => auth()->user()->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);


        return redirect()->route('employee.acp.macp.complain.index')->with('success', 'ACP/MACP Complain added successfully.');
    }
    public function edit($id)
    {



        $data = DB::table('empoyee_acp_macp_complain_details')->where('id', $id)->first();

        return view('acp-macp.complain.edit', compact('data'));
    }
    public function update(Request $request, $id)
    {
        // dd($request->all(),$id);
        // Validate the input
        $request->validate([
            'date_of_issue_of_charge_sheet' => 'required',
            'decision_date' => 'required',
            'punishment_awarded' => 'required',
            'other_details' => 'nullable',



        ]);

        // Check if a ACP/MACP Complain with the same name and category already exists
        // $exists = DB::table('empoyee_acp_macp_complain_details')
        //     ->where('level', $request->level)
        //     ->where('duty_name', $request->duty_name)
        //     ->where('id', '!=', $id)
        //     ->exists();

        // if ($exists) {
        //     return redirect()->route('employee.acp.macp.complain.index')->with('error', 'ACP/MACP Complain already exists for this category.');
        // }

        // Update the Indent Book record
        DB::table('empoyee_acp_macp_complain_details')->where('id', $id)->update([
            'date_of_issue_of_charge_sheet' => $request->date_of_issue_of_charge_sheet,
            'decision_date' => $request->decision_date,
            'punishment_awarded' => $request->punishment_awarded,
            'other_details' => $request->other_details,

            'employee_id' => auth()->user()->id,
            'updated_at' => now(),
        ]);


        return redirect()->route('employee.acp.macp.complain.index')->with('success', 'ACP/MACP Complain updated successfully.');
    }

    public function destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('empoyee_acp_macp_complain_details')->where('id', $id)->delete();

            DB::commit();

            return redirect()->route('employee.acp.macp.complain.index')->with('success', 'ACP/MACP Complain deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->route('employee.acp.macp.complain.index')->with('error', 'Failed to delete ACP/MACP Complain.');
        }
    }


}
