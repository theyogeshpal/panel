<?php

namespace App\Http\Controllers;

use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PlatformController extends Controller
{

    public function index()
    {
        $platforms = DB::table('platforms')->orderBy('platforms.id', 'DESC')->get();


        return view('traning-master.platform.index', compact('platforms'));
    }


    public function store(Request $request)
    {
        // dd($request->all());
        // Validate the input
        $request->validate([
            'name' => 'required',
           

        ]);

        DB::table('platforms')->insert([
            'name' => $request->name,
            'created_at' => now(),
            'updated_at' => now(),
        ]);


        return redirect()->route('traning.master.platform.index')->with('success', 'Platform added successfully.');
    }
    public function edit($id)
    {

        $platform = DB::table('platforms')->where('id', $id)->first();


        return view('traning-master.platform.edit', compact('platform'));
    }
    public function update(Request $request, $id)
    {
        // dd($request->all(),$id);
        // Validate the input
        $request->validate([
            'name' => 'required',
        ]);


        // Update the Indent Book record
        DB::table('platforms')->where('id', $id)->update([
            'name' => $request->name,
            'updated_at' => now(),
        ]);


        return redirect()->route('traning.master.platform.index')->with('success', 'Platform updated successfully.');
    }

    public function destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('platforms')->where('id', $id)->delete();

            DB::commit();

            return redirect()->route('traning.master.platform.index')->with('success', 'Platform deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->route('traning.master.platform.index')->with('error', 'Failed to delete Platform.');
        }
    }


}
