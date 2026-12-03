<?php

namespace App\Http\Controllers;

use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class Form16StandardDeductionController extends Controller
{

    public function index()
    {
        $financial_years = DB::table('financial_years')->get();

        $data = DB::table('form_16_standard_deduction')
        ->leftjoin('financial_years', 'form_16_standard_deduction.financial_year_id', '=', 'financial_years.id')
        ->select('form_16_standard_deduction.*', 'financial_years.name as financial_year_name')
        ->get();

        return view('organization.form_16_standard_deduction.index', compact('data', 'financial_years'));
    }


    public function store(Request $request)
    {
        // dd($request->all());
        // Validate the input
        $request->validate([
            'financial_year_id' => 'required',
            'standard_deduction' => 'required',
            'uda_exempt' => 'required',

        ]);
        // Check if a Form 16 Standard Deduction with the same name and category already exists
        $exists = DB::table('form_16_standard_deduction')
            ->where('financial_year_id', $request->financial_year_id)
            ->exists();

        if ($exists) {
                return redirect()->route('form16.standard.deduction.index')->with('error', 'Form 16 Standard Deduction already exists for this Financial Year.');
            }



        DB::table('form_16_standard_deduction')->insert([
            'standard_deduction' => $request->standard_deduction,
            'uda_exempt' => $request->uda_exempt,
            'financial_year_id' => $request->financial_year_id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);


        return redirect()->route('form16.standard.deduction.index')->with('success', 'Form 16 Standard Deduction added successfully.');
    }
    public function edit($id)
    {
        $financial_years = DB::table('financial_years')->get();

        $data = DB::table('form_16_standard_deduction')->where('id', $id)->first();
    
        return view('organization.form_16_standard_deduction.edit', compact('data', 'financial_years'));
    }
    public function update(Request $request, $id)
    {
        // dd($request->all(),$id);
        // Validate the input
        $request->validate([
            'financial_year_id' => 'required',
            'standard_deduction' => 'required',
            'uda_exempt' => 'required',

        ]);

        // Check if a Form 16 Standard Deduction with the same name and category already exists
        $exists = DB::table('form_16_standard_deduction')
            ->where('financial_year_id', $request->financial_year_id)   
            ->where('id', '!=', $id)
            ->exists();

        if ($exists) {
            return redirect()->route('form16.standard.deduction.index')->with('error', 'Form 16 Standard Deduction already exists for this Financial Year.');
        }

        // Update the Indent Book record
        DB::table('form_16_standard_deduction')->where('id', $id)->update([
            'financial_year_id' => $request->financial_year_id,
            'standard_deduction' => $request->standard_deduction,
            'uda_exempt' => $request->uda_exempt,
            'updated_at' => now(),
        ]);


        return redirect()->route('form16.standard.deduction.index')->with('success', 'Form 16 Standard Deduction updated successfully.');
    }

    public function destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('form_16_standard_deduction')->where('id', $id)->delete();

            DB::commit();

            return redirect()->route('form16.standard.deduction.index')->with('success', 'Form 16 Standard Deduction deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->route('form16.standard.deduction.index')->with('error', 'Failed to delete Form 16 Standard Deduction.');
        }
    }


}
