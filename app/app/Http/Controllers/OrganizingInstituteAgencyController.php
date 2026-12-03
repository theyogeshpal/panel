<?php

namespace App\Http\Controllers;

use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class OrganizingInstituteAgencyController extends Controller
{

    public function index()
    {
        $organizing_institute_agency = DB::table('organizing_institute_agency')->orderBy('organizing_institute_agency.id', 'DESC')->get();


        return view('traning-master.organizing-institute-agency.index', compact('organizing_institute_agency'));
    }


    public function store(Request $request)
    {
        // dd($request->all());
        // Validate the input
        $request->validate([
            'name' => 'required',
           

        ]);

        DB::table('organizing_institute_agency')->insert([
            'name' => $request->name,
            'created_at' => now(),
            'updated_at' => now(),
        ]);


        return redirect()->route('traning.master.organizing_institute_agency.index')->with('success', 'Organizing Institute/Agency added successfully.');
    }
    public function edit($id)
    {

        $organizing_institute_agency = DB::table('organizing_institute_agency')->where('id', $id)->first();


        return view('traning-master.organizing-institute-agency.edit', compact('organizing_institute_agency'));
    }
    public function update(Request $request, $id)
    {
        // dd($request->all(),$id);
        // Validate the input
        $request->validate([
            'name' => 'required',
        ]);


        // Update the Indent Book record
        DB::table('organizing_institute_agency')->where('id', $id)->update([
            'name' => $request->name,
            'updated_at' => now(),
        ]);


        return redirect()->route('traning.master.organizing_institute_agency.index')->with('success', 'Organizing Institute/Agency updated successfully.');
    }

    public function destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('organizing_institute_agency')->where('id', $id)->delete();

            DB::commit();

            return redirect()->route('traning.master.organizing_institute_agency.index')->with('success', 'Organizing Institute/Agency deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->route('traning.master.organizing_institute_agency.index')->with('error', 'Failed to delete Organizing Institute/Agency.');
        }
    }


}
