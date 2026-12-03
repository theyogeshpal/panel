<?php

namespace App\Http\Controllers;

use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SARAdministrativeResponsibilitiesController extends Controller
{

    public function index()
    {
        $data = DB::table('sar_administrative_responsbilities')->get();

        return view('organization.SAR-administrative-responsibilities.index', compact('data'));
    }


    public function store(Request $request)
    {
        // dd($request->all());
        // Validate the input
        $request->validate([
            'nature_of_activity' => 'required',
            'administrative_responsibilities' => 'required',

        ]);
        // Check if a SAR Administrative Responsibilities with the same name and category already exists
        $exists = DB::table('sar_administrative_responsbilities')
            ->where('nature_of_activity', $request->nature_of_activity)
            ->where('level', $request->level)
            ->where('administrative_responsibilities', $request->administrative_responsibilities)
            ->exists();

        if ($exists) {
            return redirect()->route('sar.administrative.responsbilities.index')->with('error', 'SAR Administrative Responsibilities already exists for this category.');
        }



        DB::table('sar_administrative_responsbilities')->insert([
            'nature_of_activity' => $request->nature_of_activity,
            'level' => $request->level ?: null,
            'administrative_responsibilities' => $request->administrative_responsibilities,
            'created_at' => now(),
            'updated_at' => now(),
        ]);


        return redirect()->route('sar.administrative.responsbilities.index')->with('success', 'SAR Administrative Responsibilities added successfully.');
    }
    public function edit($id)
    {

        $data = DB::table('sar_administrative_responsbilities')->where('id', $id)->first();
        return view('organization.SAR-administrative-responsibilities.edit', compact('data'));
    }
    public function update(Request $request, $id)
    {
        // dd($request->all(),$id);
        // Validate the input
        $request->validate([
            'nature_of_activity' => 'required',
            'administrative_responsibilities' => 'required',
        ]);

        // Check if a SAR Administrative Responsibilities with the same name and category already exists
        $exists = DB::table('sar_administrative_responsbilities')
            ->where('nature_of_activity', $request->nature_of_activity)
            ->where('level', $request->level)
            ->where('administrative_responsibilities', $request->administrative_responsibilities)
            ->where('id', '!=', $id)
            ->exists();

        if ($exists) {
            return redirect()->route('sar.administrative.responsbilities.index')->with('error', 'SAR Administrative Responsibilities already exists for this category.');
        }

        // Update the Indent Book record
        DB::table('sar_administrative_responsbilities')->where('id', $id)->update([
           'nature_of_activity' => $request->nature_of_activity,
           'level' => $request->level ?: null,
            'administrative_responsibilities' => $request->administrative_responsibilities,
            'updated_at' => now(),
        ]);


        return redirect()->route('sar.administrative.responsbilities.index')->with('success', 'SAR Administrative Responsibilities updated successfully.');
    }

    public function destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('sar_administrative_responsbilities')->where('id', $id)->delete();

            DB::commit();

            return redirect()->route('sar.administrative.responsbilities.index')->with('success', 'SAR Administrative Responsibilities deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->route('sar.administrative.responsbilities.index')->with('error', 'Failed to delete SAR Administrative Responsibilities.');
        }
    }


}
