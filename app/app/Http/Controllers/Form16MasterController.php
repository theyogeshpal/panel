<?php

namespace App\Http\Controllers;

use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class Form16MasterController extends Controller
{

    public function index()
    {
        $colleges = DB::table('colleges')->get();

        $data = DB::table('form16_master')
            ->leftJoin('colleges', 'form16_master.college_id', '=', 'colleges.id')
            ->select(
                'form16_master.*',
                'colleges.name as college_name',
            )
            ->get();

        return view('organization.form16-master.index', compact('data','colleges'));
    }


    public function store(Request $request)
    {
        // dd($request->all());
        // Validate the input
        $request->validate([
            'college_id' => 'required',
            'tan_no' => 'required',

        ]);
        // Check if a Data with the same name and category already exists
        $exists = DB::table('form16_master')
            ->where('college_id', $request->college_id)
            ->exists();

        if ($exists) {
            return redirect()->route('form16.master.index')->with('error', 'Data already exists for this category.');
        }



        DB::table('form16_master')->insert([
            'college_id' => $request->college_id,
            'pan_no' => $request->pan_no,
            'tan_no' => $request->tan_no,
            'created_at' => now(),
            'updated_at' => now(),
        ]);


        return redirect()->route('form16.master.index')->with('success', 'Data added successfully.');
    }
    public function edit($id)
    {
        $colleges = DB::table('colleges')->get();


        $data = DB::table('form16_master')->where('id', $id)->first();
    
        return view('organization.form16-master.edit', compact('data','colleges'));
    }
    public function update(Request $request, $id)
    {
        // dd($request->all(),$id);
        // Validate the input
        $request->validate([
            'college_id' => 'required',
            'tan_no' => 'required',
        ]);

        // Check if a Data with the same name and category already exists
        $exists = DB::table('form16_master')
            ->where('college_id', $request->college_id)
            ->where('id', '!=', $id)
            ->exists();

        if ($exists) {
            return redirect()->route('form16.master.index')->with('error', 'Data already exists for this category.');
        }

        // Update the Indent Book record
        DB::table('form16_master')->where('id', $id)->update([
            'college_id' => $request->college_id,
            'pan_no' => $request->pan_no,
            'tan_no' => $request->tan_no,
            'updated_at' => now(),
        ]);


        return redirect()->route('form16.master.index')->with('success', 'Data updated successfully.');
    }

    public function destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('form16_master')->where('id', $id)->delete();

            DB::commit();

            return redirect()->route('form16.master.index')->with('success', 'Data deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->route('form16.master.index')->with('error', 'Failed to delete Data.');
        }
    }


}
