<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ACPMACPIncrementController extends Controller
{

    public function index()
    {


        $data = DB::table('empoyee_acp_macp_increment_details')->where('employee_id', auth()->user()->id)->get();



        return view('acp-macp.increment.index', compact('data'));
    }


    public function store(Request $request)
    {
        // dd($request->all());
        // Validate the input
        $request->validate([
            'first_joining_designation' => 'required',
            'first_joining_date_of_joining' => 'required',
            'first_joining_pay_scale' => 'required',
            'first_joining_salary_fixed_in_pay_scale' => 'required',
            'first_joining_annual_increment_date' => 'required',




        ]);
        // Check if a ACP/MACP Increment with the same name and category already exists
        // $exists = DB::table('empoyee_acp_macp_increment_details')
        //     ->where('level', $request->level)
        //     ->where('duty_name', $request->duty_name)
        //     ->exists();

        // if ($exists) {
        //     return redirect()->route('employee.acp.macp.increment.index')->with('error', 'ACP/MACP Increment already exists for this category.');
        // }



        DB::table('empoyee_acp_macp_increment_details')->insert([
            'first_joining_designation' => $request->first_joining_designation,
            'first_joining_date_of_joining' => $request->first_joining_date_of_joining,
            'first_joining_pay_scale' => $request->first_joining_pay_scale,
            'first_joining_salary_fixed_in_pay_scale' => $request->first_joining_salary_fixed_in_pay_scale,
            'first_joining_annual_increment_date' => $request->first_joining_annual_increment_date,

            'employee_id' => auth()->user()->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);


        return redirect()->route('employee.acp.macp.increment.index')->with('success', 'ACP/MACP Increment added successfully.');
    }
    public function edit($id)
    {



        $data = DB::table('empoyee_acp_macp_increment_details')->where('id', $id)->first();

        return view('acp-macp.increment.edit', compact('data'));
    }
    public function update(Request $request, $id)
    {
        // dd($request->all(),$id);
        // Validate the input
        $request->validate([
           'first_joining_designation' => 'required',
            'first_joining_date_of_joining' => 'required',
            'first_joining_pay_scale' => 'required',
            'first_joining_salary_fixed_in_pay_scale' => 'required',
            'first_joining_annual_increment_date' => 'required',




        ]);

        // Check if a ACP/MACP Increment with the same name and category already exists
        // $exists = DB::table('empoyee_acp_macp_increment_details')
        //     ->where('level', $request->level)
        //     ->where('duty_name', $request->duty_name)
        //     ->where('id', '!=', $id)
        //     ->exists();

        // if ($exists) {
        //     return redirect()->route('employee.acp.macp.increment.index')->with('error', 'ACP/MACP Increment already exists for this category.');
        // }

        // Update the Indent Book record
        DB::table('empoyee_acp_macp_increment_details')->where('id', $id)->update([
            'first_joining_designation' => $request->first_joining_designation,
            'first_joining_date_of_joining' => $request->first_joining_date_of_joining,
            'first_joining_pay_scale' => $request->first_joining_pay_scale,
            'first_joining_salary_fixed_in_pay_scale' => $request->first_joining_salary_fixed_in_pay_scale,
            'first_joining_annual_increment_date' => $request->first_joining_annual_increment_date,


            'employee_id' => auth()->user()->id,
            'updated_at' => now(),
        ]);


        return redirect()->route('employee.acp.macp.increment.index')->with('success', 'ACP/MACP Increment updated successfully.');
    }

    public function destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('empoyee_acp_macp_increment_details')->where('id', $id)->delete();

            DB::commit();

            return redirect()->route('employee.acp.macp.increment.index')->with('success', 'ACP/MACP Increment deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->route('employee.acp.macp.increment.index')->with('error', 'Failed to delete ACP/MACP Increment.');
        }
    }


}
