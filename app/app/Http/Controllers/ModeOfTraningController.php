<?php

namespace App\Http\Controllers;

use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ModeOfTraningController extends Controller
{

    public function index()
    {
        $mode_of_tranings = DB::table('mode_of_tranings')->orderBy('mode_of_tranings.id', 'DESC')->get();


        return view('traning-master.mode-of-traning.index', compact('mode_of_tranings'));
    }


    public function store(Request $request)
    {
        // dd($request->all());
        // Validate the input
        $request->validate([
            'name' => 'required',
           

        ]);

        DB::table('mode_of_tranings')->insert([
            'name' => $request->name,
            'created_at' => now(),
            'updated_at' => now(),
        ]);


        return redirect()->route('traning.master.mode_of_traning.index')->with('success', 'Mode of Traning added successfully.');
    }
    public function edit($id)
    {

        $mode_of_traning = DB::table('mode_of_tranings')->where('id', $id)->first();


        return view('traning-master.mode-of-traning.edit', compact('mode_of_traning'));
    }
    public function update(Request $request, $id)
    {
        // dd($request->all(),$id);
        // Validate the input
        $request->validate([
            'name' => 'required',
        ]);


        // Update the Indent Book record
        DB::table('mode_of_tranings')->where('id', $id)->update([
            'name' => $request->name,
            'updated_at' => now(),
        ]);


        return redirect()->route('traning.master.mode_of_traning.index')->with('success', 'Mode of Traning updated successfully.');
    }

    public function destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('mode_of_tranings')->where('id', $id)->delete();

            DB::commit();

            return redirect()->route('traning.master.mode_of_traning.index')->with('success', 'Mode of Traning deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->route('traning.master.mode_of_traning.index')->with('error', 'Failed to delete Mode of Traning.');
        }
    }


}
